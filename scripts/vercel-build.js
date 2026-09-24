const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('🚀 Running Vercel Monorepo Build for HajjTrack Web Admin...');

const rootDir = path.join(__dirname, '..');
const webAdminDir = path.join(rootDir, 'apps', 'web-admin');

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

try {
  console.log('📦 Installing web-admin dependencies...');
  // --include=dev: Vercel sets NODE_ENV=production, which would prune devDependencies
  // (e.g. @types/leaflet.markercluster, whose `declare module "leaflet"` augmentation
  // is required for LiveMap.tsx to type-check).
  execSync('npm install --include=dev', { cwd: webAdminDir, stdio: 'inherit' });

  console.log('⚡ Running Next.js build in web-admin...');
  execSync('npm run build', { cwd: webAdminDir, stdio: 'inherit' });

  console.log('📂 Syncing .next and public to root for Vercel detection...');
  const srcNext = path.join(webAdminDir, '.next');
  const destNext = path.join(rootDir, '.next');
  copyDirRecursive(srcNext, destNext);

  const srcPublic = path.join(webAdminDir, 'public');
  const destPublic = path.join(rootDir, 'public');
  copyDirRecursive(srcPublic, destPublic);

  console.log('✅ HajjTrack build & sync completed successfully!');
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}
