import { defineConfig } from "nitro";

export default defineConfig({
  preset: "cloudflare-module",
  compatibilityDate: "2026-08-18",
  serverDir: "./server",
  watchOptions: {
    usePolling: true,
    interval: 500,
  },
});
