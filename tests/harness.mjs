import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const src=[...html.matchAll(/<script src="js\/(.+?)\.js"/g)].map(m=>m[1]).filter(f=>f!=='main')
  .map(name=>readFileSync(new URL('../js/'+name+'.js',import.meta.url),'utf8')).join('\n');
// 只取静态数据的检查用它，浏览器和测试读的是同一份脚本。
export function readData(...names){
  return vm.runInNewContext(src+'\n;({'+names.join()+'})',{console,performance,localStorage:{getItem(){},setItem(){}},document:{getElementById(){}}});
}
// extra 里的值会作为全局量进到沙箱里。
export function test(fn,extra={}){
  const store = new Map();
  let seed=912;
  const math=Object.create(Math);
  math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  vm.runInNewContext(src+'\n('+fn.toString()+')()',{
    console,assert,performance,Math:math,
    localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    document:{getElementById:id=>id==='toasts'?null:{}},render(){},...extra
  },{filename:fn.name+'.js'});
}
