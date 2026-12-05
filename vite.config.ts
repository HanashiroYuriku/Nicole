import { fileURLToPath, URL } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import laravel from "laravel-vite-plugin";
import { defineConfig } from "vite";

/**
 * `npm run build` writes public/build/ (with manifest.json). That folder is all the
 * production server needs: it never runs Node.js. Upload it whole after each build.
 */
export default defineConfig({
  plugins: [
    laravel({
      input: ["resources/js/app.tsx"],
      refresh: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./resources/js", import.meta.url)),
    },
  },
  build: {
    // The vendor chunk (React, Radix, TanStack) is ~180 kB gzipped and cached long-term.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Libraries in their own chunk: after a deploy that only changes app code, kiosks
        // re-download the small app chunk and keep the cached vendor chunk.
        codeSplitting: {
          groups: [{ name: "vendor", test: /[\\/]node_modules[\\/]/ }],
        },
      },
    },
  },
  server: {
    watch: {
      ignored: ["**/storage/framework/views/**"],
    },
  },
});
