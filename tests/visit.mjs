import {test} from './harness.mjs';

test(function visits(){
  state=newState();closeModal();state.nextRandomDay=99999;state.cash=50000;
  for(const [y,look] of [[1992,'beeper'],[1995,'hanxian'],[1999,'bar'],[2003,'flip'],[2010,'smart'],[2030,'smart']])
    assert.equal(phoneNow((y-1992)*360).look,look);
  assert.equal(phoneNow((1998-1992)*360+299).look,'hanxian');
  state.day=3;state.mail.principal0={status:'new',from:3,until:33};
  assert(pagerFace().includes('回电 2100'));
  buildShop('d1','xiaomaibu');closeModal();
  // 新来信已经达标：接下并交付，再给每位认识的街坊送礼。
  const met=Object.keys(PEOPLE).filter(knows),p=visitPlan('pref'),cash=state.cash;
  assert.deepEqual([...p.done],['principal0']);assert.equal(p.gifts.length,met.length);
  assert(visitAll('pref'));
  assert.equal(state.cash,cash+p.earn-p.cost);
  for(const g of p.gifts) assert.equal(state.npcs[g.id].favor,g.to);
  assert.equal(state.mail.principal0.status,'done');
  assert.equal(visitAll('pref'),false);
  openVisit();openPager();closeModal();
  // 满好感送水果；钱不够先顾好感低的。
  state.day+=30;state.npcs.director.favor=100;state.npcs.police.favor=0;
  assert.equal(visitPlan('pref').gifts.find(g=>g.id==='director').kind,'normal');
  state.cash=210;
  const poor=visitPlan('pref');
  assert.equal(poor.gifts[0].id,'police');assert(poor.cost<=210);assert.equal(poor.later.length,met.length-poor.gifts.length);
  visitAll('pref');assert(state.cash>=0);
  console.log('PASS 五代随身电话、一键送礼回访、钱不够时的顺序');
});
