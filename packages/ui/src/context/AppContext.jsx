import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken, clearToken } from "@nadflix/shared";
import { dict, GENRES_ID } from "../i18n/translations";

const AppContext = createContext();

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(
    () =>
      localStorage.getItem("nf-theme") ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
  );

  const [lang, setLang] = useState(
    () =>
      localStorage.getItem("nf-lang") ||
      ((navigator.language || "").startsWith("id") ? "id" : "en")
  );

  const [user, setUser] = useState(null);
  // ready = pemeriksaan token login sudah selesai
  const [ready, setReady] = useState(() => !getToken());

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("nf-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("nf-lang", lang);
  }, [lang]);

  useEffect(() => {
    if (!getToken()) return;

    api
      .get("/auth/me")
      .then((res) => setUser(res.data))
      .catch((err) => {
        // Hanya token yang ditolak server (401) yang dihapus. Server mati/maintenance
        // tidak menghapus sesi, jadi pengguna tetap login setelah koneksi pulih.
        if (err.response?.status === 401) clearToken();
      })
      .finally(() => setReady(true));
  }, []);

  // Sesi ditolak server di tengah pemakaian: kembali ke halaman login
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("nf:unauthorized", onUnauthorized);
    return () => window.removeEventListener("nf:unauthorized", onUnauthorized);
  }, []);

  const auth = async (mode, body) => {
    const { data } = await api.post(`/auth/${mode}`, body);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  // Menerjemahkan kunci teks; {n} dst. diganti nilai dari `vars`
  const t = (key, vars = {}) => {
    let text = (dict[lang] && dict[lang][key]) || dict.en[key] || key;

    Object.entries(vars).forEach(([name, value]) => {
      text = text.replace(`{${name}}`, value);
    });

    return text;
  };

  const genre = (name) => (lang === "id" ? GENRES_ID[name] || name : name);

  const country = (code) => {
    try {
      return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code;
    } catch {
      return code;
    }
  };

  // Judul, tagline, dan sinopsis film sesuai bahasa aktif
  const loc = (movie) => {
    const translations = movie.translations || {};
    const current = translations[lang] || {};
    const other = translations[lang === "id" ? "en" : "id"] || {};
    const overview = current.overview || movie.overview || other.overview || "";

    return {
      title: current.title || movie.title,
      tagline: current.tagline || movie.tagline || "",
      overview,
      fallback: !current.overview && Boolean(overview),
    };
  };

  const value = {
    theme,
    toggle: () => setTheme((x) => (x === "dark" ? "light" : "dark")),
    lang,
    setLang,
    t,
    genre,
    country,
    loc,
    user,
    ready,
    auth,
    logout,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
