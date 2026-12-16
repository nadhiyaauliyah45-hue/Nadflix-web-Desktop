const axios = require("axios");

const client = axios.create({
  baseURL: "https://api.themoviedb.org/3",
  timeout: 20000,
});

// Mengambil kunci dari beberapa nama variabel yang mungkin dipakai
const getKey = () =>
  (process.env.TMDB_API_KEY || process.env.TMDB_KEY || process.env.TMDB_API || "")
    .trim()
    .replace(/^["']|["']$/g, "");

const hasKey = () => Boolean(getKey());

// Mendukung API key v3 (query) maupun Read Access Token v4 (Bearer)
const get = (path, params = {}) => {
  const key = getKey();
  const isBearer = key.startsWith("eyJ");

  return client
    .get(path, {
      params: {
        language: "en-US",
        ...params,
        ...(isBearer ? {} : { api_key: key }),
      },
      headers: isBearer ? { Authorization: `Bearer ${key}` } : {},
    })
    .then((res) => res.data);
};

module.exports = { hasKey, get };
