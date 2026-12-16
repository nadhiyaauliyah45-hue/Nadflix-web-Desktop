const mongoose = require("mongoose");

const cached = global.__nadflixMongo || (global.__nadflixMongo = { conn: null, promise: null });

module.exports = async () => {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGO_URI belum diisi (services/api/.env untuk lokal, Environment Variables untuk Vercel)");
  }

  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        dbName: process.env.DB_NAME || "nadflix",
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 5,
      })
      .then((m) => {
        console.log("MongoDB connected");
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};
