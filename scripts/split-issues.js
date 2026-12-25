// Splits ISSUES.md into <dir>/NN.title and <dir>/NN.body for publish.sh.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/split-issues.js <output-dir>');
mkdirSync(dir, { recursive: true });
const text = readFileSync(new URL('../ISSUES.md', import.meta.url), 'utf8');
text.split(/^## /m).slice(1).forEach((section, i) => {
  const [title, ...body] = section.split('\n');
  const name = join(dir, String(i + 1).padStart(2, '0'));
  writeFileSync(`${name}.title`, title.trim());
  writeFileSync(`${name}.body`, body.join('\n').trim() + '\n');
});
