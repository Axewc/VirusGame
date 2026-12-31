// Writes dist/sw.js after `expo export`, listing every file the game needs to work offline.
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const dist = 'dist';
const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((file) => !['sw.js', 'metadata.json'].includes(file) && !file.endsWith('.map'))
  .sort();

const template = await readFile('scripts/service-worker.js', 'utf8');
const hash = createHash('sha256').update(template);
for (const file of files) hash.update(file).update(await readFile(join(dist, file)));

const urls = files.map((file) => (file === 'index.html' ? '/' : `/${file}`));
await writeFile(
  join(dist, 'sw.js'),
  template
    .replace('__VERSION__', () => hash.digest('hex').slice(0, 12))
    .replace('__FILES__', () => JSON.stringify(urls, null, 2)),
);
console.log(`dist/sw.js: ${urls.length} files`);
