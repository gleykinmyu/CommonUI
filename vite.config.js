import { svelte } from '@sveltejs/vite-plugin-svelte';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default ({ mode }) =>
  mode === 'demo'
    ? {
        plugins: [svelte(), viteSingleFile()],
        build: { outDir: 'dist/demo', rollupOptions: { input: 'index.html' } },
      }
    : {
        plugins: [svelte()],
        build: { rollupOptions: { input: 'tests/index.html' } },
      };
