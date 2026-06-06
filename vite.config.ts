import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  build: {
    // Raise the warning limit — chunks are intentionally split
    chunkSizeWarningLimit: 600,

    rollupOptions: {
      output: {
        // Split vendor code so browsers cache React separately from app code.
        // React rarely changes → long-lived cache hit on repeat visits.
        manualChunks: {
          "vendor-react":  ["react", "react-dom"],
          "vendor-router": ["react-router-dom"],
        },
      },
    },

    // Target modern browsers only — smaller output, no legacy polyfills
    target: "es2020",

    // Inline assets smaller than 4 KB as base64 — saves round-trips for tiny icons
    assetsInlineLimit: 4096,

    // Disable source maps in production for smaller bundles
    sourcemap: false,
  },

  // Pre-bundle deps so the dev server starts faster
  optimizeDeps: {
    include: ["react", "react-dom", "react-router-dom"],
  },
});
