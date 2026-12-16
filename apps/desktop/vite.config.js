import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vite";
import { createViteConfig } from "@nadflix/config/vite";

const base = createViteConfig({
  appDir: fileURLToPath(new URL(".", import.meta.url)),
  desktop: true,
});

export default defineConfig(async (env) =>
  mergeConfig(await (typeof base === "function" ? base(env) : base), {
    server: {
      watch: {
        ignored: ["**/src-tauri/**"],
      },
    },
  })
);