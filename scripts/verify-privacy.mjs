import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const privateDir = path.join(root, '.private');
const forbiddenRuntimeExtensions = new Set(['.blend', '.fbx', '.glb', '.gltf']);
const forbiddenPhotoExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic']);
const sensitiveName = /(rae|zoe|companion|reference|source[-_ ]?photo)/i;
const privateRuntimeMarker = /(?:\/@private\/companions|\.private\/companions)/;
const failures = [];

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}

function relative(file) {
  return path.relative(root, file);
}

function isGeneratedDocsScreenshot(file) {
  const normalized = file.replaceAll('\\', '/');
  return normalized.startsWith('docs/screenshots/') && /^docs\/screenshots\/\d{2}-[a-z0-9-]+\.png$/i.test(normalized);
}

for (const directory of ['public', 'dist']) {
  for (const file of walk(path.join(root, directory))) {
    const extension = path.extname(file).toLowerCase();
    const filename = path.basename(file);
    if (forbiddenRuntimeExtensions.has(extension)) {
      failures.push(`${relative(file)}: private 3D asset extension is not allowed in ${directory}/`);
    }
    if (forbiddenPhotoExtensions.has(extension) && sensitiveName.test(filename)) {
      failures.push(`${relative(file)}: possible cousin image asset is not allowed in ${directory}/`);
    }
    if (directory === 'dist' && ['.css', '.html', '.js'].includes(extension)) {
      const contents = fs.readFileSync(file, 'utf8');
      if (privateRuntimeMarker.test(contents)) {
        failures.push(`${relative(file)}: production bundle must not retain private companion loader paths`);
      }
    }
  }
}

try {
  const tracked = execFileSync('git', ['ls-files'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim().split('\n').filter(Boolean);

  for (const file of tracked) {
    const normalized = file.replaceAll('\\', '/');
    const extension = path.extname(file).toLowerCase();
    if (normalized.startsWith('.private/')) {
      failures.push(`${file}: private workspace must remain untracked`);
    }
    if (forbiddenRuntimeExtensions.has(extension)) {
      failures.push(`${file}: private 3D source or runtime asset must remain untracked`);
    }
    if (forbiddenPhotoExtensions.has(extension) && sensitiveName.test(file)) {
      if (isGeneratedDocsScreenshot(normalized)) continue;
      failures.push(`${file}: possible cousin source photo or derived image must remain untracked`);
    }
  }
} catch {
  // The project may be used before it is initialized as its own git repository.
}

fs.mkdirSync(path.join(privateDir, 'companions'), { recursive: true });

if (failures.length > 0) {
  console.error('Privacy verification failed:\n');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Privacy verification passed: private companion assets are isolated.');
