import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// KERNEX Contabilidade: servido pelo Worker do Cloudflare em /contabilidade/.
// BASE_PATH continua aceito para rodar em outro caminho (ex.: "/" no dev local).
const base = process.env.BASE_PATH || "/contabilidade/";

export default defineConfig({
  plugins: [react()],
  base,
  build: { outDir: "dist" },
  resolve: { alias: { "@": resolve(__dirname, "./src") } },
  server: { port: 3001, host: "0.0.0.0" },
  preview: { port: 4174 },
});
