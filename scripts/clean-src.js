const fs = require('fs');
const path = require('path');

/**
 * After the TypeScript build completes, the TypeScript compiler sometimes
 * generates compiled JavaScript and declaration files into the source
 * directories of our packages. These artifacts are not intended to be
 * committed to source control or distributed alongside the sources. They
 * cause hygiene checks to fail. This script scans each package's `src`
 * directory and removes any `.js` or `.d.ts` files that are not part of
 * our checked-in ambient type stubs. You can extend the `exceptions` list
 * below to preserve specific declaration files that should remain in
 * `src`.
 */

// List of relative paths (from repo root) that should not be removed even
// if they match the extension filters. For example, the server package
// contains an ambient declaration file used to stub an external module.
const exceptions = new Set([
  path.normalize('packages/server/src/types.d.ts'),
]);

const repoRoot = path.join(__dirname, '..');
const packagesDir = path.join(repoRoot, 'packages');

fs.readdirSync(packagesDir).forEach(pkg => {
  const srcDir = path.join(packagesDir, pkg, 'src');
  if (!fs.existsSync(srcDir)) return;
  fs.readdirSync(srcDir).forEach(file => {
    const fullPath = path.join(srcDir, file);
    const relPath = path.relative(repoRoot, fullPath);
    if (exceptions.has(relPath)) return;
    if (file.endsWith('.js') || file.endsWith('.d.ts')) {
      try {
        fs.unlinkSync(fullPath);
      } catch (err) {
        // Fail silently; if we can't delete a file, ignore it.
      }
    }
  });
});