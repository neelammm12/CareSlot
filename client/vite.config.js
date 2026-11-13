import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { site } from "./src/config/site.js";

const envDir = fileURLToPath(new URL("..", import.meta.url));
const manifestPath = fileURLToPath(new URL("./public/site.webmanifest", import.meta.url));

export default defineConfig(({ mode }) => {
  const { PORT = "5000" } = loadEnv(mode, envDir, "");
  const manifest = JSON.stringify({
    name: site.name,
    short_name: site.name,
    description: site.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: site.themeColor,
    theme_color: site.themeColor,
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  }, null, 2) + "\n";
  if (readFileSync(manifestPath, "utf8") !== manifest) writeFileSync(manifestPath, manifest);

  return {
    envDir,
    plugins: [react(), tailwindcss(), {
      name: "site-metadata",
      transformIndexHtml: (html) => html
        .replaceAll("%SITE_NAME%", site.name)
        .replaceAll("%SITE_DESCRIPTION%", site.description)
        .replaceAll("%SITE_THEME_COLOR%", site.themeColor),
    }],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { "/api": `http://127.0.0.1:${PORT}` },
    },
    build: {
      rolldownOptions: { checks: { bundlerTimings: false } },
    },
  };
});
