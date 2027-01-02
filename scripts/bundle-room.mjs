// The room's server in one file, for deploys that only take what is inside `supabase/functions`.
// Usage: node scripts/bundle-room.mjs <output>
import { readFileSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { dirname, resolve } from 'node:path';
import { minify } from 'terser';

const ENTRY = 'supabase/functions/room/index.ts';
const IMPORT = /^import\s+(type\s+)?[^;]*?from\s+'([^']+)';\n?/gm;

const packages = [];
const parts = [];
const seen = new Set();
const names = new Map();

function add(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const source = readFileSync(file, 'utf8');
  for (const [statement, type, from] of source.matchAll(IMPORT)) {
    if (type) continue;
    if (from.startsWith('.')) add(resolve(dirname(file), from));
    else packages.push(statement.trim());
  }
  const code = stripTypeScriptTypes(source.replace(IMPORT, '')).replace(/^export (?=const|function|class|let|async)/gm, '');
  // Everything ends up in the same scope: two things with one name would break it in silence.
  for (const [, name] of code.matchAll(/^(?:const|let|class|(?:async )?function)\s+(\w+)/gm)) {
    if (names.has(name)) throw new Error(`${name} is in ${names.get(name)} and in ${file}`);
    names.set(name, file);
  }
  if (/^(export|import)\b/m.test(code)) throw new Error(`${file} has an import or export this script does not know`);
  parts.push(code);
}

add(resolve(ENTRY));
const { code } = await minify([...packages, ...parts].join('\n'), {
  module: true,
  compress: { passes: 3, unsafe: false },
  mangle: true,
  format: { ascii_only: true, max_line_len: 2000 },
});
writeFileSync(process.argv[2], code);
console.log(`${seen.size} files, ${code.length} characters`);
