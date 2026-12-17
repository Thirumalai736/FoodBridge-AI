import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vite";

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],

    define: {
      "process.env.GOOGLE_MAPS_PLATFORM_KEY": JSON.stringify(
        process.env.GOOGLE_MAPS_PLATFORM_KEY || ""
      ),
    },

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "."),
      },
    },

    server: {
      // Frontend runs on port 3001
      port: 3000,
      host: "0.0.0.0",

      hmr: process.env.DISABLE_HMR !== "true",
      watch: process.env.DISABLE_HMR === "true" ? null : {},

      proxy: {
        // =========================
        // AUTH SERVICE - PORT 8081
        // =========================

        "/api/auth": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "/api/users": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "/api/ngos/register": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "/api/ngos/verify": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "/api/ngos/pending": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "^/api/ngos/.+/approve": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        "/api/health": {
          target: "http://localhost:8081",
          changeOrigin: true,
          secure: false,
        },

        // =========================
        // CORE SERVICE - PORT 8082
        // =========================

        "/api/ngos": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/donations": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/notifications": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/pickups": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/inspections": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/safeties": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/ngo": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/volunteers": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/volunteer-assignments": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/admin": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/analytics": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/chat": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/predictions": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },

        "/api/uploads": {
          target: "http://localhost:8082",
          changeOrigin: true,
          secure: false,
        },
      },
    },

    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (
                id.includes("node_modules/react") ||
                id.includes("node_modules/@remix-run") ||
                id.includes("node_modules/scheduler") ||
                id.includes("node_modules/use-sync-external-store")
              ) {
                return "vendor-react";
              }
              if (id.includes("@reduxjs/toolkit") || id.includes("react-redux")) {
                return "vendor-redux";
              }
              if (id.includes("recharts") || id.includes("d3")) {
                return "vendor-charts";
              }
              if (id.includes("leaflet") || id.includes("@vis.gl/react-google-maps") || id.includes("@googlemaps")) {
                return "vendor-maps";
              }
              if (id.includes("lucide-react") || id.includes("motion")) {
                return "vendor-ui";
              }
              return "vendor-libs";
            }
          },
        },
      },
    },

    test: {
      globals: true,
      environment: "jsdom",
      fileParallelism: false
    },

    preview: {
      port: 3000,
      host: "0.0.0.0",
    },
  };
});