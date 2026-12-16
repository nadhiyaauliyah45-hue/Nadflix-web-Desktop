import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { initSession, isDesktop } from "@nadflix/shared";

// Font di-bundle bersama aplikasi (tanpa Google Fonts) agar tampil sama saat offline
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/700.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/dm-mono/400.css";

import App from "./App";
import { AppProvider } from "./context/AppContext";
import "./styles/index.css";

/**
 * Memasang NADFLIX ke elemen root. Dipakai oleh apps/web dan apps/desktop.
 * Untuk desktop, panggil registerPlatform() (dan configureTokenStorage) SEBELUM mountApp().
 */
export async function mountApp(rootElement) {
  // Memuat token dari penyimpanan sebelum render pertama
  await initSession();

  const desktop = isDesktop();
  // Desktop memakai HashRouter (aman tanpa konfigurasi server); web memakai BrowserRouter
  const Router = desktop ? HashRouter : BrowserRouter;

  if (desktop) {
    document.documentElement.classList.add("desktop");

    // Matikan menu klik-kanan bawaan browser pada build release (kecuali di kolom input)
    if (import.meta.env.PROD) {
      document.addEventListener("contextmenu", (e) => {
        if (!e.target.closest("input, textarea")) e.preventDefault();
      });
    }
  }

  createRoot(rootElement).render(
    <Router>
      <AppProvider>
        <App />
      </AppProvider>
    </Router>
  );
}
