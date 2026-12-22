import { defineConfig } from 'vite';
// La build finisce in docs/, la cartella che GitHub Pages pubblica.
// base relativa: il gioco funziona anche in una sottocartella (GitHub Pages)
export default defineConfig({ base: './', build: { outDir: 'docs', emptyOutDir: true, target: 'es2022', assetsInlineLimit: f => !f.endsWith('.webp'), chunkSizeWarningLimit: 4000 } });
