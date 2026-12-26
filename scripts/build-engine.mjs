import { build } from 'esbuild';

await build({
  entryPoints: ['src/engine/headlessEntry.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'server/dist-engine.mjs',
  target: 'node20'
});

await build({
  entryPoints: ['src/engine3d/headless3dEntry.ts'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  outfile: 'server/dist-3d-bundle.js',
  target: 'es2020',
  minify: true
});

console.log('Bundled headless engines -> server/dist-engine.mjs & server/dist-3d-bundle.js');
