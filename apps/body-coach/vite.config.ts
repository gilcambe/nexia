import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import AutoImport from "unplugin-auto-import/vite";

// NEXIA Body Coach (ADR-CLONE-02): servido pelo Worker do Cloudflare em /body-coach/.
// BASE_PATH continua aceito para rodar em outro caminho (ex.: "/" no dev local).
const base = process.env.BASE_PATH || "/body-coach/";
const isPreview = process.env.IS_PREVIEW ? true : false;
// https://vite.dev/config/
export default defineConfig({
  define: {
    __BASE_PATH__: JSON.stringify(base),
    __IS_PREVIEW__: JSON.stringify(isPreview),
    // Versão do app = dia e hora da compilação (horário de Brasília), mostrada no Perfil.
    __VERSAO__: JSON.stringify(new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 16).replace(/^(\d{4})-(\d{2})-(\d{2})T/, '$3/$2/$1 ')),
  },
  plugins: [
    react(),
    AutoImport({
      imports: [
        {
          react: [
            ["default", "React"],
            "useState",
            "useEffect",
            "useContext",
            "useReducer",
            "useCallback",
            "useMemo",
            "useRef",
            "useImperativeHandle",
            "useLayoutEffect",
            "useDebugValue",
            "useDeferredValue",
            "useId",
            "useInsertionEffect",
            "useSyncExternalStore",
            "useTransition",
            "startTransition",
            "lazy",
            "memo",
            "forwardRef",
            "createContext",
            "createElement",
            "cloneElement",
            "isValidElement",
          ],
        },
        {
          "react-router-dom": [
            "useNavigate",
            "useLocation",
            "useParams",
            "useSearchParams",
            "Link",
            "NavLink",
            "Navigate",
            "Outlet",
          ],
        },
        // React i18n
        {
          "react-i18next": ["useTranslation", "Trans"],
        },
      ],
      dts: true,
    }),
  ],
  base,
  build: {
    sourcemap: isPreview,
    outDir: 'dist',
    rolldownOptions: {
      output: {
        postBanner: '/*! NEXIA Body Coach (c) 2026 Gildivan Bezerra. Todos os direitos reservados. Copia proibida. */',
        // O Worker do Cloudflare só publica extensões conhecidas: o worker do pdf.js (.mjs) sai como .js.
        assetFileNames: (info: { names?: string[]; name?: string }) =>
          /\.mjs$/.test(info.names?.[0] ?? info.name ?? '') ? 'assets/[name]-[hash].js' : 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3000,
    host: "0.0.0.0",
  },
  preview: {
    port: 4173,
  },
});
