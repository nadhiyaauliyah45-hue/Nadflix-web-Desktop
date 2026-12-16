// Kontrak API NADFLIX. Bentuk data mengikuti model Mongoose di services/api/models.

export type Role = "user" | "admin" | "superadmin";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Genre {
  id?: number;
  name: string;
}

export interface CastMember {
  name: string;
  character?: string;
  profilePath?: string;
}

export interface WatchProvider {
  id: number;
  name: string;
  logo?: string;
}

export interface RegionProviders {
  link?: string;
  flatrate: WatchProvider[];
  free: WatchProvider[];
  ads: WatchProvider[];
  rent: WatchProvider[];
  buy: WatchProvider[];
}

export interface MovieTranslation {
  title: string;
  overview: string;
  tagline: string;
}

export type MovieSource = "tmdb" | "manual";

export interface Movie {
  _id: string;
  tmdbId?: number;
  title: string;
  originalTitle?: string;
  tagline?: string;
  overview?: string;
  translations?: { en?: MovieTranslation; id?: MovieTranslation };
  posterPath?: string;
  backdropPath?: string;
  posterUrl?: string;
  releaseDate?: string;
  releaseYear?: number;
  runtime?: number;
  genres: Genre[];
  countries: string[];
  countryCodes: string[];
  originalLanguage?: string;
  voteAverage: number;
  voteCount: number;
  popularity: number;
  director?: string;
  cast?: CastMember[];
  companies?: string[];
  trailerKey?: string;
  categories: string[];
  providers?: Record<string, RegionProviders>;
  source: MovieSource;
}

export interface MovieListResponse {
  items: Movie[];
  total: number;
  page: number;
  pages: number;
}

export interface MovieFilters {
  genres: string[];
  countries: string[];
}

export interface HealthResponse {
  status: "OK";
  ok: true;
  message: string;
  apiVersion?: number;
}

export interface ApiErrorBody {
  message: string;
  maintenance?: boolean;
}

// Jenis gangguan koneksi yang ditampilkan ke pengguna
export type ConnectionIssue = "offline" | "server" | "maintenance";
