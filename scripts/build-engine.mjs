import { build } from 'esbuild';

await build({
  entryPoints: ['src/engine/headlessEntry.ts'],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: 'server/dist-engine.mjs',
  target: 'node20'
});

console.log('Bundled headless engine -> server/dist-engine.mjs');
