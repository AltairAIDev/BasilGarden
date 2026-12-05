import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  base: './',
  // Firebase is one big chunk, and it only loads when Firebase keys are set.
  build: { chunkSizeWarningLimit: 700 }
});
