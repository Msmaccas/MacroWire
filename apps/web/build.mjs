#!/usr/bin/env node
// Build script for the simple static web app. It copies files from public to dist.
import fs from 'fs';
import path from 'path';

const srcDir = path.join(process.cwd(), 'public');
const distDir = path.join(process.cwd(), 'dist');

function copyRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach(name => {
      copyRecursive(path.join(src, name), path.join(dest, name));
    });
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// Clean dist directory first
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });
copyRecursive(srcDir, distDir);
console.log(`Copied web public assets to ${distDir}`);