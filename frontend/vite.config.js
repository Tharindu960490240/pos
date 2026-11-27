import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@mui/x-charts') || id.includes('d3-')) return 'charts';
          if (id.includes('@mui/x-data-grid')) return 'grid';
          if (id.includes('@mui/icons-material')) return 'icons';
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
});
