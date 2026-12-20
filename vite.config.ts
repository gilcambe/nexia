import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NEXIA_AUTOMACOES_TOKEN': JSON.stringify(process.env.NEXIA_AUTOMACOES_TOKEN || ''),
  },
});
