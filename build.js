const esbuild = require('esbuild')

esbuild
  .build({
    entryPoints: ['src/index.ts'], // ✅ Point directly to your .ts file
    bundle: true,
    platform: 'node',
    target: 'node22',
    // minify: true,
    outfile: 'dist/bundle.js',
  })
  .catch(() => process.exit(1))
