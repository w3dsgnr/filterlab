import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  // relative base — works on GitHub Pages subpaths and file://
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
  // bind IPv4 explicitly — on Windows "localhost" may resolve to ::1 only
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
});
