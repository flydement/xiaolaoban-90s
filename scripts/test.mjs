// 并行跑完全部模拟测试。node scripts/test.mjs [browser] 跑浏览器回归，同时最多三组。
import {spawn} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {availableParallelism} from 'node:os';

const browser=process.argv[2]==='browser';
const dir=new URL('../tests/',import.meta.url);
const files=readdirSync(dir).filter(f=>browser?f.endsWith('.cjs'):f.endsWith('.mjs')&&f!=='harness.mjs').sort();
const limit=browser?2:Math.max(2,availableParallelism());
const failed=[];
const started=Date.now();
const run=file=>new Promise(done=>{
  const at=Date.now(),child=spawn(process.execPath,[new URL(file,dir).pathname],{stdio:['ignore','pipe','pipe']});
  let out='';
  child.stdout.on('data',d=>out+=d);
  child.stderr.on('data',d=>out+=d);
  child.on('close',code=>{
    if(code!==0) failed.push(file);
    console.log(`── ${file} · ${((Date.now()-at)/1000).toFixed(1)} 秒${code===0?'':' · 失败'}\n${out.trimEnd()}`);
    done();
  });
});
const queue=[...files];
await Promise.all(Array.from({length:Math.min(limit,files.length)},async()=>{ while(queue.length) await run(queue.shift()); }));
console.log(failed.length?`\n失败 ${failed.length} 组：${failed.join('、')}`:`\n全部通过 · ${files.length} 组 · ${((Date.now()-started)/1000).toFixed(1)} 秒`);
process.exitCode=failed.length?1:0;
