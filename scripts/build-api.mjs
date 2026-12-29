import { build } from 'esbuild';
import path from 'node:path';

await build({
  entryPoints: [path.resolve('server/app.ts')],
  outfile: path.resolve('api/_app.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  sourcemap: false,
  logLevel: 'info',
});
