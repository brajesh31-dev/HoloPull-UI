import {build} from 'esbuild';
import {compile} from 'svelte/compiler';
import {chromium} from 'playwright';
import {mkdtempSync,readFileSync,writeFileSync,rmSync,copyFileSync,existsSync} from 'node:fs';
import {join,resolve,sep,extname} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'node:http';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const dir=import.meta.dirname, deps=join(dir,'node_modules');
const {version}=JSON.parse(readFileSync('package.json'));
const tarball=resolve('dist',version,'holopull-'+version+'.tgz');
const windows=process.platform==='win32';
const run=(cwd,bin,args)=>execFileSync(bin,args,{cwd,stdio:'inherit',timeout:120000});
const node=(cwd,script,...args)=>run(cwd,process.execPath,[join(deps,script),...args]);
const temp=mkdtempSync(join(tmpdir(),'holopull-'));
try {
  for(const manager of ['npm','pnpm','yarn','bun']){
    const cwd=mkdtempSync(join(temp,manager));
    copyFileSync(tarball,join(cwd,'package.tgz'));
    writeFileSync(join(cwd,'package.json'),JSON.stringify({private:true,name:'consumer',type:'module',dependencies:{holopull:'file:./package.tgz'}}));
    if(manager==='npm')run(cwd,process.execPath,[process.env.npm_execpath,'install','--ignore-scripts','--no-audit','--no-fund']);
    if(manager==='pnpm')node(cwd,'pnpm/bin/pnpm.cjs','install','--ignore-scripts','--offline');
    if(manager==='yarn')node(cwd,'yarn/bin/yarn.js','install','--offline','--ignore-scripts');
    if(manager==='bun')run(cwd,join(deps,'@oven',windows?'bun-windows-x64':'bun-linux-x64','bin',windows?'bun.exe':'bun'),['install','--ignore-scripts']);
    run(cwd,process.execPath,['--input-type=module','-e',"import {HOLOPULL_COMPONENTS} from 'holopull'; if(Object.keys(HOLOPULL_COMPONENTS).length!==14) throw Error('SSR');"]);
    console.log(manager,'installed, server import passed');
    if(manager==='npm'){
      copyFileSync(join(dir,'types.ts'),join(cwd,'types.ts'));
      node(cwd,'typescript/bin/tsc','--strict','--noEmit','--module','nodenext','--target','es2022','types.ts');
      await browserChecks(join(cwd,'node_modules','holopull'));
    }
  }
} finally {rmSync(temp,{recursive:true,force:true});}

async function browserChecks(root){
  const result=await build({entryPoints:[join(dir,'entry.js')],bundle:true,format:'esm',write:false,
    define:{'process.env.NODE_ENV':'"production"'},plugins:[{name:'svelte',setup(plugin){
      plugin.onResolve({filter:/Scene\.svelte$/},()=>({path:'Scene.svelte',namespace:'scene'}));
      plugin.onLoad({filter:/.*/,namespace:'scene'},()=>({
        contents:compile('<holopull-orbit-dial></holopull-orbit-dial>',{generate:'client'}).js.code,resolveDir:dir
      }));
    }}]});
  const server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/'){
      res.setHeader('Content-Type','text/html');
      return res.end('<hp-app></hp-app><script type="module" src="/holopull.js"></script><script type="module" src="/bundle.js"></script>');
    }
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'})[extname(path)]||'application/octet-stream');
    if(path==='/bundle.js')return res.end(result.outputFiles[0].contents);
    const file=resolve(root,'.'+path);
    if(!file.startsWith(root+sep)||!existsSync(file)){res.writeHead(404);return res.end();}
    res.end(readFileSync(file));
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await chromium.launch();
    for(const name of ['vanilla','react','vue','svelte','angular','lit']){
      const page=await browser.newPage();
      page.on('pageerror',e=>console.error(e));
      await page.goto('http://127.0.0.1:'+server.address().port);
      await page.waitForFunction('window.run!==undefined');
      const value=await page.evaluate(name=>Promise.race([window.run(name),new Promise((_,reject)=>setTimeout(()=>reject(Error(name+' timeout')),30000))]),name);
      assert.deepEqual(value,['orbit-dial','change',83,'disconnected',false]);
      await page.close();
      console.log(name,'lifecycle and event passed');
    }
  }finally{await browser?.close();server.close();}
}
