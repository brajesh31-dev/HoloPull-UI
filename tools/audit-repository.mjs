import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const files = execFileSync('git', ['ls-files', '-z'], {cwd:root, encoding:'utf8'}).split('\0').filter(Boolean).sort();
const tracked = new Set(files);
const portablePaths = new Map();
const textExtensions = new Set(['.js','.mjs','.html','.css','.json','.md','.py','.txt','.svg','.yml']);
const binaryExtensions = new Set(['.png','.webp','.wav']);
const specialFiles = new Set(['.editorconfig','.gitattributes','.gitignore','.nojekyll','LICENSE']);
const formats = {};
const decoder = new TextDecoder('utf-8', {fatal:true});
for (const file of files) {
  for (const part of file.split('/').map((_,i,parts)=>parts.slice(0,i+1).join('/'))) {
    const key = part.normalize('NFC').toLowerCase();
    assert.ok(!portablePaths.has(key) || portablePaths.get(key) === part, 'Nonportable path collision: '+part);
    portablePaths.set(key,part);
  }
}
const index = execFileSync('git',['ls-files','--stage','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
for (const entry of index) assert.match(entry,/^100(?:644|755) [0-9a-f]+ 0\t/,'Unexpected tracked index entry: '+entry);
const json = p => JSON.parse(readFileSync(join(root,p),'utf8'));
const registry = json('registry.json');
const pkg = json('package.json');
assert.equal(pkg.private,true,'Package publication guard must remain active');
assert.ok(pkg.files.includes('LICENSE'),'Distribution notice must be staged');
assert.match(pkg.author, /^Brajesh Kumar \(/);
const license = readFileSync(join(root,'LICENSE'),'utf8');
for (const holder of ['Brajesh Kumar','Justin Fink (finktheartist)']) {
  assert.ok(license.includes('Copyright (c) 2026 '+holder),'Missing copyright in LICENSE');
}
assert.equal(license.split('The above copyright notice and this permission notice shall be included').length,3);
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
    assert.ok(textExtensions.has(ext)||binaryExtensions.has(ext)||specialFiles.has(file),'Unclassified tracked file: '+file);
    const label = ext || file;
    formats[label]=(formats[label]||0)+1;
    if (!binaryExtensions.has(ext)) {
      const text=decoder.decode(data);
      assert.ok(!text.includes('\0'),'NUL in tracked text: '+file);
    }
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
  assert.deepEqual([...versions],['0.187.0'],'Three.js import-map version drift');
  assert.equal(json('tools/dependencies/package.json').dependencies.three,[...versions][0]);
  // Diagnostic only: the existing public entry is browser-oriented. Record actual
  // Node import behavior without pretending a known compatibility gap has passed.
  const ssr = spawnSync(process.execPath,['--input-type=module','-e',"await import('./holopull.js')"],{cwd:root,encoding:'utf8',timeout:10000});
  assert.ifError(ssr.error);
  const nodeImport = {status:ssr.status,diagnostic:ssr.status===0?'import succeeded':String(ssr.stderr).split('\n').find(line=>/ReferenceError:|TypeError:|Error:/.test(line))||'import failed'};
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
  const starSource=readFileSync(join(root,'star-pull/index.html'),'utf8');
  const fields=['tag','cap','capShade','tagBg','main','core','fx','smoke'];
  function tierPalette(source){
    const literal=source.match(/(?:export )?const TIERS\s*=\s*\[([\s\S]*?)\n\];/);
    assert.ok(literal,'Tier palette not found');
    const entries=[...literal[1].matchAll(/\{([^{}]+)\}/g)];
    assert.equal(entries.length,5);
    return entries.map(entry=>fields.map(key=>{
      const m=entry[1].match(new RegExp("(?:^|[,\\s])"+key+"\\s*:\\s*(\\[[^\\]]*\\]|'[^']*')"));
      assert.ok(m,'Missing palette field '+key);
      return m[1].replace(/\s*,\s*/g,',');
    }));
  }
  assert.deepEqual(tierPalette(starSource),tierPalette(engine),'Star Pull tier palette drift');
  console.log('Five shared and Star Pull rarity palettes match.');
  for(const x of pkg.files){
    assert.ok(tracked.has(x)||files.some(p=>p.startsWith(x.endsWith('/')?x:x+'/')),'Missing package entry '+x);
    assert.ok(!/^(?:tests|tools|\.github)(?:\/|$)/.test(x),'Development files in package allowlist');
  }
  const duplicates=[...digestGroups.values()].filter(g=>g.length>1);
  console.log(JSON.stringify({trackedFiles:files.length,classifiedFormats:formats,nodeImport,jsSyntax:js,html,inlineSyntax:inline,localReferences:refs,componentCount:slugs.size,stickerCount:catalog.length,duplicateGroups:duplicates,externalOrigins:[...external].sort(),threeVersions:[...versions]},null,2));
  console.log('Repository audit passed (static scope; not runtime certification).');
}finally{rmSync(temp,{recursive:true,force:true});}
