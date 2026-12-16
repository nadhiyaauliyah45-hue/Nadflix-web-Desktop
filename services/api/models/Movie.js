const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    tmdbId: { type: Number, unique: true, sparse: true },

    // Informasi dasar
    title: { type: String, required: true },
    originalTitle: String,
    tagline: String,
    overview: String,
    // {en: {title, overview, tagline}, id: {...}}
    translations: { type: Object, default: {} },

    // Gambar
    posterPath: String,
    backdropPath: String,
    posterUrl: String,
    posterPublicId: String,

    // Rilis dan produksi
    releaseDate: Date,
    releaseYear: Number,
    runtime: Number,
    genres: [{ id: Number, name: String }],
    countries: [String],
    countryCodes: [String],
    originalLanguage: String,

    // Penilaian
    voteAverage: { type: Number, default: 0 },
    voteCount: { type: Number, default: 0 },
    popularity: { type: Number, default: 0 },

    // Kru dan media
    director: String,
    cast: [{ name: String, character: String, profilePath: String }],
    companies: [String],
    trailerKey: String,
    categories: [String],

    // Ketersediaan tonton: {ID: {link, flatrate, free, ads, rent, buy}}
    providers: { type: Object, default: {} },
    providersSyncedAt: Date,

    // Sumber data
    source: { type: String, enum: ["tmdb", "manual"], default: "manual" },
    importedAt: Date,
    lastSyncedAt: Date,
    trendingYear: Number,
  },
  { timestamps: true, minimize: false }
);

movieSchema.index({ title: "text", originalTitle: "text", overview: "text" });
movieSchema.index({ releaseYear: -1 });
movieSchema.index({ popularity: -1 });
movieSchema.index({ countryCodes: 1 });

module.exports = mongoose.model("Movie", movieSchema);
