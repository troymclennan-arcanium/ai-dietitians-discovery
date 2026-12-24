import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// Served from GitHub Pages at https://troymclennan-arcanium.github.io/ai-dietitians-discovery/
// SITE_URL and SITE_BASE let the same source build for local preview.
const site = process.env.SITE_URL || 'http://localhost:4321';
const base = process.env.SITE_BASE || '/';

export default defineConfig({
  site,
  base,
  integrations: [react()],
  build: { assets: '_a', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
