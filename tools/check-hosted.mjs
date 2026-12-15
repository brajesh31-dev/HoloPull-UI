import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const base = new URL(process.env.SITE || 'https://brajesh31-dev.github.io/HoloPull-UI/');
assert.equal(base.protocol,'https:');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const registry = JSON.parse(readFileSync('registry.json','utf8'));
async function read(path) {
  const response = await fetch(new URL(path,base),{cache:'no-store',signal:AbortSignal.timeout(20000)});
  assert.ok(response.ok,path+' HTTP '+response.status);
  return response.text();
}
let last;
for(let attempt=0;attempt<6;attempt++){
  try {
    const version=JSON.parse(await read('version.json'));
    if(process.env.GITHUB_SHA) assert.equal(version.commit,process.env.GITHUB_SHA);
    assert.deepEqual(JSON.parse(await read('registry.json')),registry);
    for(const path of ['index.html','stage.html','holopull.js','LICENSE','NOTICE.md','downloads/1.2.0/index.html','downloads/1.2.0/installer.json','downloads/1.2.0/SHA256SUMS',...Object.values(registry).map(x=>x.slug+'/index.html')]) {
      assert.ok((await read(path)).length,path+' empty');
    }
    console.log('Hosted version and '+Object.keys(registry).length+' component routes verified');
    last=undefined;break;
  } catch(error){last=error; if(attempt<5) await new Promise(r=>setTimeout(r,10000));}
}
if(last) throw last;
