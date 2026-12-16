import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ConnectionIssue } from "@nadflix/types";
import { getToken, clearToken } from "./session";

// VITE_API_URL boleh berupa "https://host", "https://host/" atau "https://host/api".
// Tanpa VITE_API_URL (mode web dev) dipakai "/api" lewat proxy Vite.
const origin = String(import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

export const API_BASE = origin ? `${origin}/api` : "/api";

const api = axios.create({ baseURL: API_BASE, timeout: 20000 });

const emit = (name: string, detail?: unknown) =>
  window.dispatchEvent(new CustomEvent(name, { detail }));

// Jenis masalah koneksi, atau null bila bukan masalah koneksi (mis. 404/400)
export function classifyError(err: unknown): ConnectionIssue | null {
  if (axios.isCancel(err)) return null;

  const error = err as AxiosError<{ maintenance?: boolean }>;

  if (!error.response) {
    return navigator.onLine === false ? "offline" : "server";
  }

  const { status, data } = error.response;
  if (status === 503 && data?.maintenance) return "maintenance";
  if ([502, 503, 504].includes(status)) return "server";
  return null;
}

let currentIssue: ConnectionIssue | null = null;

// Status koneksi terakhir (dipakai banner yang baru dipasang agar tidak kehilangan info)
export const getCurrentIssue = (): ConnectionIssue | null => currentIssue;

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => {
    if (currentIssue) {
      currentIssue = null;
      emit("nf:connection", { status: "ok" });
    }
    return res;
  },
  (err: AxiosError) => {
    const issue = classifyError(err);

    if (issue && issue !== currentIssue) {
      currentIssue = issue;
      emit("nf:connection", { status: issue });
    }

    // Sesi kedaluwarsa/tidak valid pada endpoint selain login & register
    const url = err.config?.url || "";
    const isAuthForm = /\/auth\/(login|register)$/.test(url);
    if (err.response?.status === 401 && !isAuthForm) {
      clearToken();
      emit("nf:unauthorized");
    }

    return Promise.reject(err);
  }
);

export type HealthResult = { ok: true } | { ok: false; kind: ConnectionIssue };

// Pemeriksaan kesehatan server (tanpa token, tanpa interceptor)
export async function checkHealth(): Promise<HealthResult> {
  try {
    await axios.get(`${API_BASE}/health`, { timeout: 8000 });
    return { ok: true };
  } catch (err) {
    return { ok: false, kind: classifyError(err) || "server" };
  }
}

// URL gambar dari CDN TMDB
export const img = (path?: string | null, size = "w500"): string | null =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

export default api;
