// Negara yang data ketersediaan tontonnya disimpan
export const REGIONS = [
  "ID", "US", "GB", "SG", "MY", "AU", "IN", "JP",
  "KR", "TH", "FR", "ES", "DE", "CA", "BR", "PH",
];

export const getRegion = () => {
  try {
    return localStorage.getItem("nf-region") || "ID";
  } catch {
    return "ID";
  }
};

export const saveRegion = (region) => {
  try {
    localStorage.setItem("nf-region", region);
  } catch {
    // abaikan bila penyimpanan tidak tersedia
  }
};

// Beranda resmi platform (bukan halaman film)
const OFFICIAL_SITES = [
  ["netflix", "https://www.netflix.com"],
  ["amazon prime", "https://www.primevideo.com"],
  ["prime video", "https://www.primevideo.com"],
  ["amazon video", "https://www.primevideo.com"],
  ["disney", "https://www.disneyplus.com"],
  ["apple tv", "https://tv.apple.com"],
  ["viu", "https://www.viu.com"],
  ["vidio", "https://www.vidio.com"],
  ["iqiyi", "https://www.iq.com"],
  ["wetv", "https://wetv.vip"],
  ["max", "https://www.max.com"],
  ["hbo", "https://www.max.com"],
  ["youtube", "https://www.youtube.com"],
  ["google play", "https://play.google.com/store/movies"],
  ["hulu", "https://www.hulu.com"],
  ["paramount", "https://www.paramountplus.com"],
  ["mubi", "https://mubi.com"],
];

export const officialUrl = (name) => {
  const lower = (name || "").toLowerCase();
  const match = OFFICIAL_SITES.find(([key]) =>
    new RegExp("\\b" + key + "\\b").test(lower)
  );
  return match ? match[1] : null;
};

// Genre TMDB: [id, nama Inggris]
export const GENRE_LIST = [
  [28, "Action"],
  [12, "Adventure"],
  [16, "Animation"],
  [35, "Comedy"],
  [80, "Crime"],
  [99, "Documentary"],
  [18, "Drama"],
  [10751, "Family"],
  [14, "Fantasy"],
  [36, "History"],
  [27, "Horror"],
  [10402, "Music"],
  [9648, "Mystery"],
  [10749, "Romance"],
  [878, "Science Fiction"],
  [10770, "TV Movie"],
  [53, "Thriller"],
  [10752, "War"],
  [37, "Western"],
];
