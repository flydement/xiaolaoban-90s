// dev.html 是开发入口。线上的 index.html 由它生成：所有脚本和样式都在一个文件里，
// 更新时不会出现“新页面配旧脚本”，那会读坏存档。--check 只核对，不写文件。
// 将同一入口里的本地样式和脚本按原顺序嵌入。图像、提示音和电台均由游戏自身生成。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const html=read('dev.html')
  .replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  .replace(/<script src="(js\/[\w.-]+\.js)"><\/script>/g,(_,file)=>{
    const js=read(file);
    assert(!/<\/script/i.test(js),'脚本含未转义的结束标签 '+file);
    return '<script>\n'+js+'\n</script>';
  });
assert(!/<(?:script|link|img)\b[^>]*(?:href|src)=(?!["']data:)/i.test(html),'存在未打包的外部引用');
if(process.argv.includes('--check')){
  assert(read('index.html')===html,'index.html 不是最新的，请运行 npm run build');
  console.log('index.html 与源码一致');
  process.exit(0);
}
writeFileSync(new URL('index.html',root),html);
mkdirSync(new URL('dist/',root),{recursive:true});
const output=new URL('dist/小老板-城南七街.html',root);
writeFileSync(output,html);
console.log('已生成离线单文件 '+fileURLToPath(output)+' · '+Math.ceil(Buffer.byteLength(html)/1024)+' KiB');
