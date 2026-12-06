import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// Writes sw.js into the build, with the list of files to cache for offline use and a version that changes
// whenever any of them does. Music is left out: it is large and streamed.
function serviceWorker() {
  return {
    name: 'basil-service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter(f => !f.endsWith('.map'));
      const extra = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
        'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
      const precache = ['./', ...[...files, ...extra].filter(f => f !== 'index.html').map(f => './' + f)];
      const version = createHash('sha256').update(files.sort().join('\n')).update(
        files.map(f => bundle[f].code ?? bundle[f].source ?? '').join('')).digest('hex').slice(0, 12);
      const source = readFileSync(new URL('./pwa/sw.js', import.meta.url), 'utf8')
        .replace('__VERSION__', JSON.stringify(version))
        .replace('__PRECACHE__', JSON.stringify(precache));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    }
  };
}

export default defineConfig({
  plugins: [tailwindcss(), svelte(), serviceWorker()],
  base: './',
  // Firebase is one big chunk, and it only loads when Firebase keys are set.
  build: { chunkSizeWarningLimit: 700 }
});
