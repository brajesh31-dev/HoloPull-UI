import {readFileSync, mkdirSync, copyFileSync, readdirSync, lstatSync, writeFileSync, mkdtempSync, renameSync, rmSync, existsSync, realpathSync} from 'node:fs';
import {join, dirname, relative, resolve, isAbsolute, sep} from 'node:path';
const pkg = JSON.parse(readFileSync('package.json'));
const files = new Set(['.nojekyll','package.json']);
function add(path) {
  if (typeof path !== 'string' || isAbsolute(path) || path.split(/[\\/]+/).some(part => part === '..')) throw Error('Invalid preview source path: '+path);
  const stat = lstatSync(path);
  if (stat.isDirectory()) {
    for (const name of readdirSync(path)) add(join(path,name));
  } else if (stat.isFile() && !relative('.',path).startsWith('..') &&
      /\.(html|js|ts|css|png|webp|wav|json|svg|md|xml|txt)$|^LICENSE$/.test(path)) {
    files.add(path);
  } else throw Error('Unexpected preview file '+path);
}
pkg.files.forEach(add);
const requestedStage = resolve(process.env.PREVIEW_DIR || '_pages');
const root = realpathSync('.');
// Resolve existing ancestors before any directory creation or replacement.
// An alias into the source tree must not bypass the staging boundary.
function canonicalOutput(path) {
  try {
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) throw Error('Refusing symbolic-link preview path: '+path);
    return realpathSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const parent = dirname(path);
    if (parent === path) throw error;
    return join(canonicalOutput(parent), relative(parent,path));
  }
}
const stage = canonicalOutput(requestedStage);
const inside = (parent, child) => {const r=relative(parent,child);return r==='' || (!isAbsolute(r) && r!=='..' && !r.startsWith('..'+sep));};
if (inside(stage,root) || (inside(root,stage) && stage!==join(root,'_pages'))) throw Error('Preview must be _pages or an output directory outside the source tree');
const marker = '.holopull-stage';
if (existsSync(stage)) {
  if (!lstatSync(stage).isDirectory() || !existsSync(join(stage,marker)) || !lstatSync(join(stage,marker)).isFile() || readFileSync(join(stage,marker),'utf8')!=='HoloPull staged output\n') throw Error('Refusing to replace an unowned preview directory: '+stage);
}
mkdirSync(dirname(stage),{recursive:true});
const temp=mkdtempSync(join(dirname(stage),'.holopull-build-'));
try {
  for (const file of files) {
    const dest=join(temp,file);
    mkdirSync(dirname(dest),{recursive:true});
    copyFileSync(file,dest);
  }
  writeFileSync(join(temp,'version.json'),JSON.stringify({commit:process.env.GITHUB_SHA || 'local'}));
  writeFileSync(join(temp,marker),'HoloPull staged output\n');
  if (existsSync(stage)) {
    const backup=mkdtempSync(join(dirname(stage),'.holopull-old-'));
    const old=join(backup,'stage');
    renameSync(stage,old);
    try { renameSync(temp,stage); } catch(error) { renameSync(old,stage); throw error; }
    rmSync(backup,{recursive:true,force:true});
  } else renameSync(temp,stage);
} finally { rmSync(temp,{recursive:true,force:true}); }
console.log('Staged',files.size,'files');
