import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync, copyFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('staging validates ownership, prevents traversal and replaces only its own output', () => {
  const tmp=mkdtempSync(join(tmpdir(),'hp-build-test-'));
  try{
    const root=join(tmp,'source'), stage=join(tmp,'stage');
    mkdirSync(root);
    copyFileSync(new URL('../build.mjs',import.meta.url),join(root,'build.mjs'));
    writeFileSync(join(root,'.nojekyll'),'');
    writeFileSync(join(root,'README.md'),'example');
    const manifest=files=>writeFileSync(join(root,'package.json'),JSON.stringify({files}));
    manifest(['README.md']);
    const build=output=>spawnSync(process.execPath,['build.mjs'],{cwd:root,env:{...process.env,PREVIEW_DIR:output},encoding:'utf8'});
    const ok=output=>{const r=build(output);assert.equal(r.status,0,r.stderr);};
    const fails=output=>{const r=build(output);assert.notEqual(r.status,0);};
    ok(stage);
    assert.equal(readFileSync(join(stage,'README.md'),'utf8'),'example');
    writeFileSync(join(root,'README.md'),'changed');
    ok(stage);
    assert.equal(readFileSync(join(stage,'README.md'),'utf8'),'changed');
    const unowned=join(tmp,'unowned');mkdirSync(unowned);
    writeFileSync(join(unowned,'keep'),'keep');
    fails(unowned);assert.equal(readFileSync(join(unowned,'keep'),'utf8'),'keep');
    fails(root);fails(tmp);fails(join(root,'unexpected'));
    assert.equal(existsSync(join(root,'unexpected')),false);
    manifest(['../unowned']);
    fails(stage);
    assert.equal(readFileSync(join(stage,'README.md'),'utf8'),'changed');
    symlinkSync(join(unowned,'keep'),join(root,'alias.md'));
    manifest(['alias.md']);
    fails(stage);
    assert.equal(readFileSync(join(unowned,'keep'),'utf8'),'keep');
  }finally{rmSync(tmp,{recursive:true,force:true});}
});
