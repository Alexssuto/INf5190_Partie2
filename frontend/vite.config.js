import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // En développement ("npm run dev" dans frontend/), Vite tourne sur le
    // port 5173 : on redirige les appels /api vers le serveur Express (3000).
    // Ainsi le frontend peut toujours faire fetch('/api/...').
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
