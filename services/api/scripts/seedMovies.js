// Seed film dari TMDB (termasuk terjemahan ID/EN dan penyedia tonton).
// Jalankan: npm run seed:movies -- --limit=100   (atau: npm run seed:200)
// Aman dijalankan berulang: data TMDB di-upsert, film buatan admin (manual) tidak disentuh.
const env = require("../config/env");
const mongoose = require("mongoose");
const Movie = require("../models/Movie");
const { get, hasKey } = require("../services/tmdb");

const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const LIMIT = Number(limitArg ? limitArg.split("=")[1] : 0) || 100;
const YEAR = new Date().getFullYear();
const startedAt = Date.now();

// Semakin besar target, semakin banyak halaman TMDB yang dibaca (per 100 film = 1x).
// Film Indonesia tidak diskalakan agar porsinya di katalog tetap sama.
const SCALE = Math.max(1, Math.ceil(LIMIT / 100));
const pagesFor = (category, pages) =>
  category === "Indonesian Cinema" ? pages : pages * SCALE;

// Negara yang data ketersediaan tontonnya disimpan
const PROVIDER_COUNTRIES = [
  "ID", "US", "GB", "SG", "MY", "AU", "IN", "JP",
  "KR", "TH", "FR", "ES", "DE", "CA", "BR", "PH",
];

// Sumber daftar film: [kategori, endpoint, parameter, jumlah halaman]
const SOURCES = [
  ["Trending Weekly", "/trending/movie/week", {}, 2],
  ["Trending Daily", "/trending/movie/day", {}, 1],
  ["Popular", "/movie/popular", {}, 2],
  ["Top Rated", "/movie/top_rated", {}, 1],
  [
    `${YEAR} Release`,
    "/discover/movie",
    { primary_release_year: YEAR, sort_by: "popularity.desc" },
    3,
  ],
  [
    "Indonesian Cinema",
    "/discover/movie",
    {
      with_original_language: "id",
      region: "ID",
      sort_by: "popularity.desc",
      "primary_release_date.gte": `${YEAR - 1}-01-01`,
    },
    3,
  ],
  ...["KR", "JP", "GB", "IN", "TH", "CN", "FR", "ES", "AU"].map((code) => [
    "International Cinema",
    "/discover/movie",
    { with_origin_country: code, sort_by: "popularity.desc" },
    1,
  ]),
];

const toProviderList = (list) =>
  (list || [])
    .slice()
    .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99))
    .map((p) => ({ id: p.provider_id, name: p.provider_name, logo: p.logo_path }));

const trimProviders = (results) => {
  const output = {};

  for (const code of PROVIDER_COUNTRIES) {
    const entry = results?.[code];
    if (!entry) continue;

    output[code] = {
      link: entry.link,
      flatrate: toProviderList(entry.flatrate),
      free: toProviderList(entry.free),
      ads: toProviderList(entry.ads),
      rent: toProviderList(entry.rent),
      buy: toProviderList(entry.buy),
    };
  }

  return output;
};

// Langkah 1: kumpulkan kandidat film unik dari semua sumber
async function collectCandidates(report) {
  const pool = new Map();

  for (const [category, endpoint, params, pages] of SOURCES) {
    for (let page = 1; page <= pagesFor(category, pages); page++) {
      try {
        const data = await get(endpoint, { ...params, page });

        for (const item of data.results) {
          if (!item.poster_path) continue;

          if (pool.has(item.id)) {
            report.duplicates++;
          } else {
            pool.set(item.id, { categories: new Set() });
          }

          pool.get(item.id).categories.add(category);
        }
      } catch (err) {
        console.warn("Gagal", endpoint, err.message);
      }
    }
  }

  return pool;
}

// Langkah 2: ambil detail satu film dan simpan (upsert) ke MongoDB
async function importMovie(id, categorySet, report) {
  const detail = await get(`/movie/${id}`, {
    append_to_response: "credits,videos,watch/providers",
  });
  const indonesian = await get(`/movie/${id}`, { language: "id-ID" }).catch(
    () => null
  );

  const hasOverview = detail.overview || indonesian?.overview;
  if (!hasOverview || !detail.release_date) {
    throw new Error("data tidak lengkap");
  }

  const existing = await Movie.findOne({ tmdbId: id });
  if (existing && existing.source === "manual") {
    report.skippedManual++;
    return;
  }

  const trailer = (detail.videos?.results || []).find(
    (v) => v.site === "YouTube" && v.type === "Trailer"
  );
  const productionCountries = detail.production_countries || [];
  const countries = productionCountries.map((c) => c.name);
  const countryCodes = productionCountries.map((c) => c.iso_3166_1);

  const categories = [...categorySet];
  if (
    detail.original_language === "id" &&
    !categories.includes("Indonesian Cinema")
  ) {
    categories.push("Indonesian Cinema");
  }
  if (
    !categories.includes("Indonesian Cinema") &&
    !categories.includes("International Cinema")
  ) {
    categories.push("International Cinema");
  }

  const providers = trimProviders(detail["watch/providers"]?.results);
  if (providers.ID) report.withProviders++;

  await Movie.updateOne(
    { tmdbId: id },
    {
      $set: {
        title: detail.title,
        originalTitle: detail.original_title,
        tagline: detail.tagline,
        overview: detail.overview || indonesian?.overview || "",
        translations: {
          en: {
            title: detail.title,
            overview: detail.overview || "",
            tagline: detail.tagline || "",
          },
          id: {
            title: indonesian?.title || "",
            overview: indonesian?.overview || "",
            tagline: indonesian?.tagline || "",
          },
        },
        posterPath: detail.poster_path,
        backdropPath: detail.backdrop_path,
        releaseDate: detail.release_date,
        releaseYear: Number(detail.release_date.slice(0, 4)),
        runtime: detail.runtime,
        genres: detail.genres,
        countries,
        countryCodes,
        originalLanguage: detail.original_language,
        voteAverage: detail.vote_average,
        voteCount: detail.vote_count,
        popularity: detail.popularity,
        director: (detail.credits?.crew || []).find((c) => c.job === "Director")
          ?.name,
        cast: (detail.credits?.cast || []).slice(0, 10).map((c) => ({
          name: c.name,
          character: c.character,
          profilePath: c.profile_path,
        })),
        companies: (detail.production_companies || []).map((c) => c.name),
        trailerKey: trailer?.key,
        categories,
        providers,
        providersSyncedAt: new Date(),
        source: "tmdb",
        trendingYear: YEAR,
        lastSyncedAt: new Date(),
      },
      $setOnInsert: { importedAt: new Date() },
    },
    { upsert: true }
  );

  report.saved++;
  countries.forEach((name) => {
    report.byCountry[name] = (report.byCountry[name] || 0) + 1;
  });
}

async function main() {
  if (!hasKey()) {
    throw new Error(
      [
        "TMDB_API_KEY tidak terbaca.",
        `  File .env: ${env.exists ? "ada" : "TIDAK ADA"} (${env.envPath})`,
        `  Variabel yang terbaca: ${env.keysFound.join(", ") || "(tidak ada)"}`,
        "  Pastikan ada baris: TMDB_API_KEY=isi_key_anda (simpan sebagai UTF-8).",
      ].join("\n")
    );
  }

  if (!process.env.MONGO_URI) {
    throw new Error(
      `MONGO_URI (atau MONGODB_URI) tidak terbaca. Variabel yang terbaca: ${
        env.keysFound.join(", ") || "(tidak ada)"
      }`
    );
  }

  await mongoose.connect(process.env.MONGO_URI, {
    dbName: process.env.DB_NAME || "nadflix",
  });

  const report = {
    duplicates: 0,
    failed: 0,
    saved: 0,
    skippedManual: 0,
    withProviders: 0,
    byCountry: {},
  };

  const pool = await collectCandidates(report);

  // Film Indonesia diprioritaskan agar pasti ikut tersimpan
  const isIndonesian = ([, value]) =>
    value.categories.has("Indonesian Cinema") ? 1 : 0;
  const candidates = [...pool.entries()]
    .sort((a, b) => isIndonesian(b) - isIndonesian(a))
    .slice(0, Math.ceil(LIMIT * 1.3));

  console.log(`Kandidat unik: ${pool.size}. Memproses sampai ${LIMIT} film...`);

  for (const [id, { categories }] of candidates) {
    if (report.saved >= LIMIT) break;

    try {
      await importMovie(id, categories, report);
      if (report.saved % 10 === 0 && report.saved > 0) {
        console.log(`  ${report.saved}/${LIMIT} tersimpan...`);
      }
    } catch (err) {
      report.failed++;
      console.warn("Gagal film", id, err.message);
    }
  }

  const indonesianTotal = await Movie.countDocuments({
    categories: "Indonesian Cinema",
  });

  console.log("\n=== SEED REPORT ===");
  console.log({
    disimpan: report.saved,
    target: LIMIT,
    film_indonesia_di_db: indonesianTotal,
    punya_data_tonton_ID: report.withProviders,
    gagal: report.failed,
    duplikat: report.duplicates,
    dilewati_manual: report.skippedManual,
    detik: ((Date.now() - startedAt) / 1000).toFixed(1),
    sumber: "TMDB API (data tonton: JustWatch via TMDB)",
  });
  console.log("Per negara:", report.byCountry);

  if (report.saved < LIMIT) {
    console.log(
      `Catatan: hanya ${report.saved} film valid tersedia; tidak ada data yang dibuat-buat.`
    );
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("\n" + err.message);
  process.exit(1);
});
