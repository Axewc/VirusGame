// Writes dist/sw.js after `expo export`, listing every file the game needs to work offline.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const dist = 'dist';
const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => !['sw.js', 'metadata.json', 'vercel.json'].includes(file) && !file.endsWith('.map'))
  .sort();

const template = await readFile('scripts/service-worker.js', 'utf8');
const hash = createHash('sha256').update(template);
for (const file of files) hash.update(file).update(await readFile(join(dist, file)));

// Only what the page itself loads is needed without a connection. The rest is downloaded when it is used: playing online.
const page = await readFile(join(dist, 'index.html'), 'utf8');
// The preview image is only for messaging apps.
const later = files.filter((file) => file === 'share.png' || (file.endsWith('.js') && !page.includes(file)));
const urls = files
  .filter((file) => !later.includes(file))
  .map((file) => (file === 'index.html' ? '/' : `/${file}`));
await writeFile(
  join(dist, 'sw.js'),
  template
    .replace('__VERSION__', () => hash.digest('hex').slice(0, 12))
    .replace('__FILES__', () => JSON.stringify(urls, null, 2)),
);
console.log(`dist/sw.js: ${urls.length} files, and ${later.length} for later`);
