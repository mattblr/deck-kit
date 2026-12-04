// npm run dev      the speaker's view at /, the shared window at /present/, the script at /script/
// npm run build    dist/: those three pages, ready for any static host
//                  dist-artifact/deck.html: the deck in one self-contained file, to share as it is
// DECK=name picks decks/name (decks/foir by default). three.js alone is most of a deck's 700 kB, so the
// chunk-size warning starts higher than Vite's default.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const root = import.meta.dirname;
const at = (...p: string[]): string => resolve(root, ...p);

export default defineConfig(({ mode }) => {
  const name = process.env['DECK'] ?? 'foir';
  const deck = at('decks', name);
  for (const file of ['deck.ts', 'theme.ts', 'content.json', 'SCRIPT.md'])
    if (!existsSync(resolve(deck, file))) throw new Error(`decks/${name}/${file} is missing.`);
  const artifact = mode === 'artifact';
  return {
    base: './',
    resolve: { alias: { '@engine': at('engine/index.ts'), '@deck': deck } },
    plugins: artifact ? [viteSingleFile()] : [],
    build: artifact
      ? { outDir: 'dist-artifact', emptyOutDir: true, chunkSizeWarningLimit: 1200, rolldownOptions: { input: at('deck.html') } }
      : { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200, rolldownOptions: { input: { speaker: at('index.html'), present: at('present/index.html'), script: at('script/index.html') } } },
  };
});
