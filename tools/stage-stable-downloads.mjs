import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const version = '1.2.0';
// Recorded from the published GitHub Release's asset digests. Preview builds
// must not regenerate or replace these versioned files.
const assets = {
  'holopull-1.2.0.tgz': '3673e86ee49fbc456a929158252157d5f2a61f162c81dbbfa47676019bfd897e',
  'holopull-1.2.0.zip': '1ec6cd998b4906281eb8645fa6e1dd67359a2257e1a5932177665b2bba28c4a7',
  'installer.json': '6d9063073c19df4229390bb4cb118f1247ec5280ba4006fc7dd81e7118bfed3e',
  SHA256SUMS: 'd6ca48b56fe1b365cf0cb01f62800bb5bcc7e1aaf77f46b50c31057b2e33778d'
};
const release = `https://github.com/brajesh31-dev/HoloPull-UI/releases/download/v${version}/`;
const downloaded = [];
for (const [name, digest] of Object.entries(assets)) {
  const response = await fetch(new URL(name, release), { signal: AbortSignal.timeout(30000) });
  assert.ok(response.ok, `${name} returned HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, `${name} does not match the released file`);
  downloaded.push([name, bytes]);
}
const out = join('_pages', 'downloads', version);
await mkdir(out, { recursive: true });
for (const [name, bytes] of downloaded) await writeFile(join(out, name), bytes);
await writeFile(join(out, 'index.html'), `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>HoloPull UI v${version} downloads</title>
<main><h1>HoloPull UI v${version} downloads</h1>
<p>These files match the existing <a href="https://github.com/brajesh31-dev/HoloPull-UI/releases/tag/v${version}">GitHub Release</a>. They are not a build of the current preview.</p>
<ul>${Object.keys(assets).map(name => `<li><a href="${name}">${name}</a></li>`).join('')}</ul>
<p><a href="../../">Back to the live gallery</a></p></main>
</html>
`);
console.log(`Staged ${downloaded.length} unchanged release assets for v${version}.`);
