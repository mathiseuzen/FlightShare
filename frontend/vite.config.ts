import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

// In development, Vite forwards /api to the back-end (see frontend/README.md),
// so the browser only talks to one origin and no CORS setup is needed.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icon.svg"],
      manifest: {
        name: "FlightShare",
        short_name: "FlightShare",
        description: "Share the cost of a private flight with a licensed pilot.",
        theme_color: "#0057D9",
        background_color: "#F5F7FB",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
      workbox: {
        // The UI font is precached too (Latin subsets only), so the app looks the same offline.
        globPatterns: ["**/*.{js,css,html,svg}", "**/*-latin-*.woff2"],
        navigateFallbackDenylist: [/^\/api/],
        runtimeCaching: [],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:3000" },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
