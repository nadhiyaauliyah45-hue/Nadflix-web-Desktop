import { GENRE_LIST } from "../constants";

// Helper formulir film (halaman admin): nilai awal, konversi, dan validasi.

export const EMPTY_FORM = {
  title: "",
  titleId: "",
  originalTitle: "",
  tagline: "",
  overview: "",
  overviewId: "",
  releaseDate: "",
  runtime: "",
  voteAverage: "",
  director: "",
  countryCodes: "",
  originalLanguage: "",
  genres: [],
  trailer: "",
  posterUrl: "",
  cast: "",
};

const splitCodes = (text) =>
  text
    .split(",")
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);

// Dokumen film dari API -> nilai formulir
export const toForm = (movie) => ({
  title: movie.title || "",
  titleId: movie.translations?.id?.title || "",
  originalTitle: movie.originalTitle || "",
  tagline: movie.tagline || "",
  overview: movie.translations?.en?.overview || movie.overview || "",
  overviewId: movie.translations?.id?.overview || "",
  releaseDate: movie.releaseDate ? String(movie.releaseDate).slice(0, 10) : "",
  runtime: movie.runtime ?? "",
  voteAverage: movie.voteAverage ?? "",
  director: movie.director || "",
  countryCodes: (movie.countryCodes || []).join(", "),
  originalLanguage: movie.originalLanguage || "",
  genres: (movie.genres || []).map((g) => g.name),
  trailer: movie.trailerKey || "",
  posterUrl: movie.posterUrl || "",
  cast: (movie.cast || [])
    .map((c) => `${c.name} | ${c.character || ""}`)
    .join("\n"),
});

// Mengambil kode video dari URL YouTube (atau memakai teks apa adanya)
const youtubeKey = (value) => {
  const text = value.trim();
  const match = text.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{6,})/);
  return match ? match[1] : text;
};

// Nilai formulir -> body permintaan API
export const toBody = (form, existing) => {
  const codes = splitCodes(form.countryCodes);
  const translations = existing?.translations || {};
  let names = null;

  try {
    names = new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    names = null;
  }

  return {
    title: form.title.trim(),
    originalTitle: form.originalTitle.trim(),
    tagline: form.tagline.trim(),
    overview: form.overview.trim(),
    translations: {
      ...translations,
      en: {
        ...(translations.en || {}),
        title: form.title.trim(),
        overview: form.overview.trim(),
        tagline: form.tagline.trim(),
      },
      id: {
        ...(translations.id || {}),
        title: form.titleId.trim(),
        overview: form.overviewId.trim(),
      },
    },
    releaseDate: form.releaseDate,
    runtime: form.runtime === "" ? 0 : Number(form.runtime),
    voteAverage: form.voteAverage === "" ? 0 : Number(form.voteAverage),
    director: form.director.trim(),
    countryCodes: codes,
    countries: codes.map((code) => (names && names.of(code)) || code),
    originalLanguage: form.originalLanguage.trim().toLowerCase(),
    genres: form.genres.map((name) => ({
      id: GENRE_LIST.find((g) => g[1] === name)?.[0],
      name,
    })),
    trailerKey: youtubeKey(form.trailer),
    posterUrl: form.posterUrl.trim(),
    cast: form.cast
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, ...character] = line.split("|");
        return { name: name.trim(), character: character.join("|").trim() };
      }),
  };
};

// Mengembalikan objek galat per field (kosong bila valid)
export const validate = (form, t) => {
  const errors = {};
  const required = t("admin.errRequired");

  if (!form.title.trim()) errors.title = required;
  if (!form.overview.trim()) errors.overview = required;
  if (!form.releaseDate) errors.releaseDate = required;

  if (
    form.voteAverage !== "" &&
    !(Number(form.voteAverage) >= 0 && Number(form.voteAverage) <= 10)
  ) {
    errors.voteAverage = t("admin.errRating");
  }

  if (form.runtime !== "" && !(Number(form.runtime) >= 0)) {
    errors.runtime = t("admin.errNumber");
  }

  if (form.posterUrl && !/^https?:\/\//i.test(form.posterUrl)) {
    errors.posterUrl = t("admin.errUrl");
  }

  if (splitCodes(form.countryCodes).some((code) => !/^[A-Z]{2}$/.test(code))) {
    errors.countryCodes = t("admin.errCountry");
  }

  return errors;
};
