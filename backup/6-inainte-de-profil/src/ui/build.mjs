// Packs React, Recharts and Remotion's Player with the files here into src/v6/ui.js, which build.py puts inside the page.
import { build } from 'esbuild'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const d = fileURLToPath(new URL('.', import.meta.url)), out = d + '../v6/ui.js';
await build({ entryPoints: [d + 'index.jsx'], outfile: out, bundle: true, minify: true, format: 'iife', globalName: 'UI', target: 'es2022', jsx: 'automatic', legalComments: 'none', charset: 'utf8', define: { 'process.env.NODE_ENV': '"production"' } });
// The page is one inline script, so a closing tag inside a string must not end it.
fs.writeFileSync(out, fs.readFileSync(out, 'utf8').replaceAll('</script', '<\\/script'));
console.log('ui.js', fs.statSync(out).size / 1024 | 0, 'KB');
