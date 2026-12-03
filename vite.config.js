import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/spending-tracker/",

  plugins: [
    react(),

    VitePWA({
      registerType: "prompt",

      includeAssets: [
        "icon.svg",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable.png",
      ],

      manifest: {
        id: "./",
        name: "Margin - Spending Tracker",
        short_name: "Margin",

        description:
          "Every cent accounted for. Every day intentional.",

        theme_color: "#392C25",
        background_color: "#F4EFE5",

        display: "standalone",
        orientation: "portrait-primary",

        start_url: "./",
        scope: "./",

        categories: [
          "finance",
          "productivity",
          "lifestyle",
        ],

        icons: [
          {
            src: "icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icon-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      workbox: {
        globPatterns: [
          "**/*.{js,css,html,ico,png,svg,woff,woff2}",
        ],

        cleanupOutdatedCaches: true,

        navigateFallback: "index.html",

        runtimeCaching: [
          {
            urlPattern:
              /^https:\/\/fonts\.googleapis\.com\/.*/i,

            handler: "StaleWhileRevalidate",

            options: {
              cacheName: "margin-google-fonts-css",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern:
              /^https:\/\/fonts\.gstatic\.com\/.*/i,

            handler: "CacheFirst",

            options: {
              cacheName: "margin-google-fonts-files",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});