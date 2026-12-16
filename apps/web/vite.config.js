import { fileURLToPath } from "node:url";
import { createViteConfig } from "@nadflix/config/vite";

export default createViteConfig({ appDir: fileURLToPath(new URL(".", import.meta.url)) });
