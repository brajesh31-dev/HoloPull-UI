import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const files = execFileSync('git', ['ls-files', '-z'], {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean).sort();
const tracked = new Set(files);
const json = p => JSON.parse(readFileSync(join(root,p),'utf8'));
const registry = json('registry.json');
const pkg = json('package.json');
assert.equal(pkg.private,true,'Publication guard must remain active');
const temp = mkdtempSync(join(tmpdir(),'hp-audit-'));
const digestGroups = new Map(), hosts = new Map(), versions = new Set();
let js = 0, inline = 0, html = 0, refs = 0;
const external = new Set();
function checkSyntax(p, label) {
  try { execFileSync(process.execPath,['--check',p],{stdio:'pipe'}); }
  catch (e) { throw Error(label + ': ' + (e.stderr?.toString() || e.message)); }
}
function localRef(from, value) {
  if (!value || !value.startsWith('.') || value.includes('$' + '{')) return;
  const clean=value.split(/[?#]/,1)[0];
  if (!clean) return;
  const absolute=resolve(root,dirname(from),clean);
  const name=relative(root,absolute).split(sep).join('/');
  assert.ok(!name.startsWith('../') && !name.startsWith('/'),from+' escapes repository: '+value);
  assert.ok((name === '' && tracked.has('index.html')) || tracked.has(name) || tracked.has(name+'/index.html') || (existsSync(absolute) && lstatSync(absolute).isDirectory() && files.some(p=>p.startsWith(name+'/'))),from+' missing local reference: '+value);
  refs++;
}
try {
  for(const file of files){
    const full=join(root,file);
    assert.ok(lstatSync(full).isFile(),'Nonregular tracked file: '+file);
    assert.ok(!/(^|\/)(node_modules|_pages|dist|__pycache__|\.venv)(\/|$)/.test(file),'Generated directory tracked: '+file);
    const data=readFileSync(full);
    const hash=createHash('sha256').update(data).digest('hex');
    if(!digestGroups.has(hash))digestGroups.set(hash,[]);
    digestGroups.get(hash).push(file);
    const ext=extname(file);
    if(ext==='.json') JSON.parse(data.toString('utf8'));
    if(ext==='.js'||ext==='.mjs'){
      checkSyntax(full,file);js++;
    }
    if(ext==='.html'||ext==='.js'||ext==='.mjs'||ext==='.css'){
      // Audit application sources, not tests or the audit's own fixtures.
      if(file.startsWith('tests/')||file.startsWith('tools/'))continue;
      const s=data.toString('utf8');
      if(ext==='.html'){
        html++;
        for(const m of s.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
          const attrs=m[1], body=m[2];
          if(/\bsrc\s*=/.test(attrs))continue;
          if(/\btype\s*=\s*["']importmap["']/i.test(attrs)){
            const map=JSON.parse(body);
            for(const url of Object.values(map.imports||{})){
              const version=String(url).match(/\/three@(\d+\.\d+\.\d+)\//);
              assert.ok(version,file+' has an unexpected import-map dependency: '+url);
              versions.add(version[1]);
            }
            continue;
          }
          if(/\btype\s*=/.test(attrs)&&!/\btype\s*=\s*["'](?:module|text\/javascript|application\/javascript)["']/i.test(attrs))continue;
          if(!body.trim())continue;
          const output=join(temp,'inline-'+(++inline)+(/\btype\s*=\s*["']module["']/i.test(attrs)?'.mjs':'.cjs'));
          writeFileSync(output,body);
          checkSyntax(output,file+' inline script '+inline);
        }
        for(const m of s.matchAll(/<(?:script|link|img|iframe|a)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi))localRef(file,m[1]);
      }
      for(const m of s.matchAll(/\b(?:from\s*|import\s*)['"](\.{1,2}\/[^'"\r\n]+)['"]/g))localRef(file,m[1]);
      for(const m of s.matchAll(/https?:\/\/[^\s"'<>\\)]+/g)){
        try{const url=new URL(m[0]);external.add(url.origin);hosts.set(url.hostname,(hosts.get(url.hostname)||0)+1);}catch{}
      }
    }
  }
  assert.deepEqual([...versions],['0.170.0'],'Three.js import-map version drift');
  assert.equal(json('tools/dependencies/package.json').dependencies.three,[...versions][0]);
  // The wrapper only registers in a browser. Stub the base class to compare
  // the pure metadata without loading or executing the embedded scenes.
  globalThis.HTMLElement=class {};
  const {HOLOPULL_COMPONENTS}=await import('../holopull.js');
  assert.deepEqual(HOLOPULL_COMPONENTS,registry,'Wrapper/registry metadata drift');
  const slugs=new Set();
  for(const item of Object.values(registry)){
    assert.ok(!slugs.has(item.slug),'Duplicate scene slug');
    slugs.add(item.slug);
    assert.ok(tracked.has(item.slug+'/index.html'));
    assert.ok(pkg.files.includes(item.slug+'/'),'Scene missing from package allowlist');
  }
  const catalog=json('stickers/catalog.json');
  const engine=readFileSync(join(root,'engine/holopull-engine.js'),'utf8');
  const marker=engine.match(/export const STICKER_CATALOG\s*=\s*\[([\s\S]*?)\];/);
  assert.ok(marker,'Engine sticker catalog not found');
  const embedded=[...marker[1].matchAll(/\{\s*id:\s*['"]([a-z0-9-]+)['"]\s*,\s*tier:\s*([1-5])\s*,/g)].map(m=>[m[1],Number(m[2])]);
  assert.deepEqual(embedded,catalog.map(x=>[x.id,x.tier]),'Embedded sticker ID/tier drift');
  for(const x of pkg.files){
    assert.ok(tracked.has(x)||files.some(p=>p.startsWith(x.endsWith('/')?x:x+'/')),'Missing package entry '+x);
    assert.ok(!/^(?:tests|tools|\.github)(?:\/|$)/.test(x),'Development files in package allowlist');
  }
  const duplicates=[...digestGroups.values()].filter(g=>g.length>1);
  console.log(JSON.stringify({trackedFiles:files.length,jsSyntax:js,html,inlineSyntax:inline,localReferences:refs,componentCount:slugs.size,stickerCount:catalog.length,duplicateGroups:duplicates,externalOrigins:[...external].sort(),threeVersions:[...versions]},null,2));
  console.log('Repository audit passed (static scope; not runtime certification).');
}finally{rmSync(temp,{recursive:true,force:true});}
