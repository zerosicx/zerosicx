import { sitePages } from './scripts/pages/plugin';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss(), sitePages()],
  server: {
    open: true,
  },
  build: {
    rollupOptions: { input: { game: 'world/index.html', pages: 'src/pages/main.ts' } },
    assetsInlineLimit: 0, // keep all assets as separate files (important for tilemaps/spritesheets)
  },
});
