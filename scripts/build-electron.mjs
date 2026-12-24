import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function buildElectron() {
  const sharedConfig = {
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['electron'],
    sourcemap: true,
    tsconfig: path.join(rootDir, 'tsconfig.node.json'),
  };

  await Promise.all([
    build({
      ...sharedConfig,
      entryPoints: [path.join(rootDir, 'src/main/index.ts')],
      outfile: path.join(rootDir, 'dist-electron/main/index.cjs'),
    }),
    build({
      ...sharedConfig,
      entryPoints: [path.join(rootDir, 'src/preload/index.ts')],
      outfile: path.join(rootDir, 'dist-electron/preload/index.cjs'),
    }),
  ]);
}

buildElectron().catch((err) => {
  console.error(err);
  process.exit(1);
});
