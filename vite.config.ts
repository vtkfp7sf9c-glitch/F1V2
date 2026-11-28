import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { mistralChatPlugin } from './server/mistral-chat';

export default defineConfig(({ mode }) => {
  // Charge .env dans process.env (toutes les variables, pas seulement VITE_*) :
  // MISTRAL_API_KEY reste ainsi côté serveur — seuls les préfixes VITE_ sont
  // exposés au client par Vite, et aucun fichier de src/ ne l'importe.
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    process.env[key] ??= value;
  }
  return {
    plugins: [react(), mistralChatPlugin()],
    // Chemin relatif pour pouvoir héberger l'app dans un sous-dossier.
    base: './',
  };
});
