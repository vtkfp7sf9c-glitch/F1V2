import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Chemin relatif pour pouvoir héberger l'app dans un sous-dossier.
  base: './',
});
