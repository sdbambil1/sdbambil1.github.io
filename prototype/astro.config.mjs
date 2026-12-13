import { defineConfig } from "astro/config";
export default defineConfig({ output: "static", base: process.env.ASTRO_PREVIEW_BASE || "/", build: { format: "file" }, trailingSlash: "never", site: "https://sdbambil1.github.io" });
