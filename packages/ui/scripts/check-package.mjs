import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const fonts = {
  'geist-sans-variable.woff2': '46525b05bbf4527d263f8624ca7024c7d0dce3c64430267d30c31c6dd3821e4d',
  'inter-normal-variable.ttf': '29160a80ff49ddcab2c97711247e08b1fab27a484a329ce8b813d820dc559031',
  'jetbrains-mono-latin-variable.woff2': '18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e',
};
for (const [name, expected] of Object.entries(fonts)) {
  assert.equal(
    createHash('sha256')
      .update(await readFile(`dist/fonts/${name}`))
      .digest('hex'),
    expected,
    name,
  );
}
for (const name of ['geist', 'inter', 'jetbrains-mono']) {
  assert.match(await readFile(`dist/fonts/licenses/${name}-ofl.txt`, 'utf8'), /SIL OPEN FONT LICENSE/);
}
for (const name of ['LICENSE', 'NOTICE', 'THIRD_PARTY_NOTICES.md', 'dist/assets/icon.svg', 'dist/styles.css']) {
  assert.ok((await readFile(name)).length, name);
}
const entry = await readFile('dist/button.js', 'utf8');
assert.match(entry, /["']use client["']/);
console.log('UI package assets, licenses and client entry passed');
