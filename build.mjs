// The 3D scene comes from Heliarch: here there are the editor and the pages around it.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { build } from 'esbuild';
import { buildScene } from 'heliarch/scene/build.mjs';

const from = 'node_modules/heliarch/';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
await build({ entryPoints: ['app.mjs'], bundle: true, minify: true, format: 'esm', outfile: 'dist/app.js' });
await buildScene(`${process.cwd()}/dist/scene`);
cpSync('index.html', 'dist/index.html'); cpSync('tankarch.css', 'dist/tankarch.css'); cpSync(`${from}app/app.css`, 'dist/app.css'); cpSync(`${from}web/fonts`, 'dist/fonts', { recursive: true }); cpSync(`${from}brand/icon.svg`, 'dist/icon.svg');
