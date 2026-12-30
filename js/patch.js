'use strict';

/* 局部更新：把新 HTML 对到现有节点上，只改有变化的地方。
   按下鼠标到松开之间过了一天，按钮还是同一个，点击和键盘焦点都不丢。
   带 data-action 的节点以全部 data 属性为身份，动作变了就换新节点，免得误点成别的操作。 */
function nodeKey(node){
  return node.dataset?.action?node.nodeName+JSON.stringify(node.dataset):node.nodeName;
}
function patchAttributes(old,next){
  for(const {name} of [...old.attributes]) if(!next.hasAttribute(name)) old.removeAttribute(name);
  for(const {name,value} of next.attributes) if(old.getAttribute(name)!==value) old.setAttribute(name,value);
}
function patchChildren(old,next){
  const pool=new Map();
  for(const node of old.childNodes){
    const key=nodeKey(node);
    if(!pool.has(key)) pool.set(key,[]);
    pool.get(key).push(node);
  }
  const pairs=[...next.childNodes].map(node=>[pool.get(nodeKey(node))?.shift(),node]);
  // 先撤走用不上的，剩下的多半已经在原位，不必挪动。
  for(const rest of pool.values()) for(const node of rest) node.remove();
  let at=old.firstChild;
  for(const [mine,node] of pairs){
    if(!mine){ old.insertBefore(node,at);continue; }
    if(mine===at) at=at.nextSibling;
    else old.insertBefore(mine,at);
    if(mine.isEqualNode(node)) continue;
    if(mine.nodeType!==1){ mine.nodeValue=node.nodeValue;continue; }
    patchAttributes(mine,node);
    patchChildren(mine,node);
  }
}
// 只换一格：身份没变就改原节点，变了才换新的。
function patchTile(mine,html){
  const box=document.createElement('template');
  box.innerHTML=html;
  const node=box.content.firstElementChild;
  if(nodeKey(mine)!==nodeKey(node)){ mine.replaceWith(node);return; }
  patchAttributes(mine,node);
  patchChildren(mine,node);
}
function patchHTML(el,html){
  const box=document.createElement('template');
  box.innerHTML=html;
  patchChildren(el,box.content);
}
