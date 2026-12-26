// The editor and the 3D scene come from Heliarch: here there is only the page around them.
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { build } from 'esbuild';
import { parse } from 'yaml';
import { buildScene } from 'heliarch/scene/build.mjs';

const from = 'node_modules/heliarch/';
const yaml = { name: 'yaml', setup: (b) => b.onLoad({ filter: /\.yaml$/ }, ({ path }) => ({ contents: JSON.stringify(parse(readFileSync(path, 'utf8'))), loader: 'json' })) };
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
await build({ entryPoints: ['app.mjs'], bundle: true, minify: true, format: 'esm', outfile: 'dist/app.js', plugins: [yaml] });
await buildScene(`${process.cwd()}/dist/scene`);
cpSync('index.html', 'dist/index.html'); cpSync(`${from}app/app.css`, 'dist/app.css'); cpSync(`${from}web/fonts`, 'dist/fonts', { recursive: true }); cpSync(`${from}brand/icon.svg`, 'dist/icon.svg');
