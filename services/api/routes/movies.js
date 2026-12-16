const router = require("express").Router();
const Movie = require("../models/Movie");
const { protect, admin } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const AVAILABILITY_TYPES = ["flatrate", "free", "ads"];

// Hanya field berikut yang boleh diisi admin lewat API
const EDITABLE_FIELDS = [
  "title",
  "originalTitle",
  "tagline",
  "overview",
  "translations",
  "posterUrl",
  "releaseDate",
  "releaseYear",
  "runtime",
  "genres",
  "countries",
  "countryCodes",
  "originalLanguage",
  "voteAverage",
  "voteCount",
  "popularity",
  "director",
  "cast",
  "companies",
  "trailerKey",
  "categories",
];

const pickEditable = (body) =>
  EDITABLE_FIELDS.reduce((result, key) => {
    if (body && body[key] !== undefined) result[key] = body[key];
    return result;
  }, {});

// Mengembalikan daftar pesan galat (kosong bila valid)
const validate = (data, isCreate) => {
  const errors = [];

  if ((isCreate || "title" in data) && !String(data.title || "").trim()) {
    errors.push("Judul wajib diisi");
  }

  if ((isCreate || "overview" in data) && !String(data.overview || "").trim()) {
    errors.push("Sinopsis wajib diisi");
  }

  if (
    (isCreate || "releaseDate" in data) &&
    (!data.releaseDate || isNaN(new Date(data.releaseDate)))
  ) {
    errors.push("Tanggal rilis tidak valid");
  }

  if ("voteAverage" in data && !(data.voteAverage >= 0 && data.voteAverage <= 10)) {
    errors.push("Rating harus 0-10");
  }

  if ("runtime" in data && !(data.runtime >= 0)) {
    errors.push("Durasi tidak valid");
  }

  if (data.posterUrl && !/^https?:\/\//i.test(data.posterUrl)) {
    errors.push("URL poster harus diawali http:// atau https://");
  }

  return errors;
};

// Kode negara dua huruf, bawaan ID
const toRegion = (value) =>
  String(value || "ID").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2) || "ID";

// ---------- Metadata untuk filter ----------

router.get(
  "/meta/filters",
  asyncHandler(async (_req, res) => {
    const [genres, countries] = await Promise.all([
      Movie.distinct("genres.name"),
      Movie.distinct("countryCodes"),
    ]);

    res.json({ genres: genres.sort(), countries: countries.sort() });
  })
);

router.get(
  "/meta/providers",
  asyncHandler(async (req, res) => {
    const region = toRegion(req.query.region);

    const lists = await Promise.all(
      AVAILABILITY_TYPES.map((type) =>
        Movie.distinct(`providers.${region}.${type}.name`)
      )
    );

    res.json({ region, providers: [...new Set(lists.flat())].sort() });
  })
);

// ---------- Read ----------

router.get(
  "/",
  asyncHandler(async (req, res) => {
    // Paksa menjadi string: mencegah query seperti ?genre[$ne]=x menyuntikkan operator MongoDB
    const str = (value) => (value === undefined ? undefined : String(value));
    const q = str(req.query.q);
    const genre = str(req.query.genre);
    const country = str(req.query.country);
    const year = str(req.query.year);
    const minRating = str(req.query.minRating);
    const category = str(req.query.category);
    const platform = str(req.query.platform);
    const sort = str(req.query.sort) || "popularity";
    const page = Math.max(+req.query.page || 1, 1);
    const limit = Math.min(+req.query.limit || 20, 50);
    const filter = {};

    if (q) filter.$text = { $search: q };
    if (genre) filter["genres.name"] = genre;
    if (country) filter.countryCodes = String(country).toUpperCase();
    if (minRating && !Number.isNaN(+minRating)) filter.voteAverage = { $gte: +minRating };
    if (category) filter.categories = category;

    if (["tmdb", "manual"].includes(req.query.source)) {
      filter.source = req.query.source;
    }

    if (year) {
      // "2020" atau rentang "2015-2020"; nilai yang bukan angka diabaikan (bukan 500)
      const [from, to] = year.split("-").map(Number);
      if (Number.isInteger(from)) {
        filter.releaseYear = Number.isInteger(to) ? { $gte: from, $lte: to } : from;
      }
    }

    if (platform) {
      const region = toRegion(req.query.region);
      filter.$or = AVAILABILITY_TYPES.map((type) => ({
        [`providers.${region}.${type}.name`]: platform,
      }));
    }

    const sortBy = {
      popularity: { popularity: -1 },
      rating: { voteAverage: -1 },
      newest: { releaseDate: -1 },
    }[sort] || { popularity: -1 };

    const [items, total] = await Promise.all([
      Movie.find(filter)
        .select("-providers -cast -companies")
        .sort(sortBy)
        .skip((page - 1) * limit)
        .limit(limit),
      Movie.countDocuments(filter),
    ]);

    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  })
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const movie = await Movie.findById(req.params.id).catch(() => null);

    if (!movie) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }

    res.json(movie);
  })
);

// ---------- Create ----------

router.post(
  "/",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const data = pickEditable(req.body);
    const errors = validate(data, true);

    if (errors.length) {
      return res.status(400).json({ message: errors.join("; ") });
    }

    data.releaseYear = new Date(data.releaseDate).getUTCFullYear();

    try {
      const movie = await Movie.create({
        ...data,
        categories: data.categories?.length ? data.categories : ["Manual"],
        source: "manual",
      });

      res.status(201).json(movie);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  })
);

// ---------- Update ----------

router.put(
  "/:id",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const data = pickEditable(req.body);
    const errors = validate(data, false);

    if (errors.length) {
      return res.status(400).json({ message: errors.join("; ") });
    }

    if (data.releaseDate) {
      data.releaseYear = new Date(data.releaseDate).getUTCFullYear();
    }

    try {
      // Film yang diubah admin ditandai manual agar tidak ditimpa seed
      const movie = await Movie.findByIdAndUpdate(
        req.params.id,
        { ...data, source: "manual" },
        { new: true, runValidators: true }
      );

      if (!movie) {
        return res.status(404).json({ message: "Film tidak ditemukan" });
      }

      res.json(movie);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  })
);

// ---------- Delete ----------

router.delete(
  "/:id",
  protect,
  admin,
  asyncHandler(async (req, res) => {
    const movie = await Movie.findByIdAndDelete(req.params.id).catch(() => null);

    if (!movie) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }

    res.json({ message: "Dihapus" });
  })
);

module.exports = router;
