import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../js/data.js');

const errors = [];
function assert(cond, msg){ if(!cond) errors.push(msg); }

const biz = Object.values(D.BIZ);
const tierCounts = {};
for (const b of biz) tierCounts[b.tier] = (tierCounts[b.tier] || 0) + 1;

assert(biz.length === 50, `业态数量应为 50，实际 ${biz.length}`);
for (let t = 1; t <= 10; t++) assert(tierCounts[t] > 0, `缺少 ${t} 级业态`);
for (let lv = 1; lv <= 10; lv++) assert(!!D.LEVELS[lv], `缺少等级 ${lv} 配置`);

for (const b of biz) {
  assert(b.id && b.name, '业态缺少 id/name');
  assert(!!D.SIZE_TYPES[b.size], `${b.name} 的规格 ${b.size} 未定义`);
  assert(b.build > 0 && b.traffic > 0 && b.conv > 0 && b.price > 0, `${b.name} 数值必须为正`);
  assert(b.conv <= 1, `${b.name} 转化率应 ≤ 1`);
  assert(b.basePros > 0, `${b.name} 缺少基础繁荣度`);
  assert(!!b.icon && /^#/.test(b.color || ''), `${b.name} 缺少图标或颜色`);
  assert(b.tier >= 1 && b.tier <= 10, `${b.name} 等级越界`);
  for (const [bid, rate] of Object.entries(b.adapt)) {
    assert(!!D.BUILDINGS[bid], `${b.name} 适配了不存在的建筑 ${bid}`);
    assert(rate > 0 && rate <= 2, `${b.name} 对 ${bid} 的适配倍率不合理: ${rate}`);
  }
  if (b.special) assert(!!D.ROLE_BASE[b.special], `${b.name} 特殊岗位 ${b.special} 不在 ROLE_BASE`);
}

const doorIds = new Set([...D.DOORS,...D.EXPANSION_DOORS,...D.BELT_DOORS].map(d => d.id));
assert(doorIds.size === D.CITY_DOOR_COUNT, '门面 id 重复');
for (const d of D.DOORS) {
  assert(!!D.SIZE_TYPES[d.size], `门面 ${d.name} 规格未定义`);
  if (D.DOOR_SLOT[d.id]) assert(!!D.BUILDINGS[D.STREETS[d.street].slots[D.DOOR_SLOT[d.id]]], `门面 ${d.name} 相邻槽位无效`);
}
for (const id of Object.keys(D.DOOR_SLOT)) assert(doorIds.has(id), `DOOR_SLOT 指向不存在的门面 ${id}`);
assert(D.DOORS.some(d => d.size === 'small') && D.DOORS.some(d => d.size === 'medium') && D.DOORS.some(d => d.size === 'large'), '门面规格不全');
assert(D.DOORS.length === 120 && D.EXPANSION_DOORS.length===67 && D.BELT_DOORS.length===81 && D.CITY_DOOR_COUNT===268 && Object.keys(D.STREETS).length === 7, '城市门面数量不符');
for(const st of Object.values(D.STREETS)){
  assert(st.doors.some(d=>d.size==='large'),st.name+' 缺整栋');
  const area=new Set();
  for(const [id,[x,y,w,h]] of Object.entries(st.blocks)){
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++){
      const key=i+','+j;
      assert(i>0 && j>0 && i<=st.size && j<=st.size && i!==st.roadX && j!==st.roadY,st.name+id+' 溢出或压路');
      assert(!area.has(key),st.name+id+' 地块重叠');
      area.add(key);
    }
  }
  assert(area.size===(st.size-1)**2,st.name+' 地图有空洞');
  const ex=D.STREET_EXPANSION[st.id];
  for(const [id,[x,y,w,h]] of Object.entries(ex.blocks)){
    for(let i=x;i<x+w;i++) for(let j=y;j<y+h;j++){
      const key=i+','+j;
      assert(i>0 && j>0 && i<=ex.size && j<=ex.size && i!==st.roadX && j!==st.roadY,st.name+id+' 扩建溢出或压路');
      assert(!area.has(key),st.name+id+' 扩建重叠');
      area.add(key);
    }
  }
  assert(area.size===(ex.size-1)**2,st.name+' 扩建地图有空洞');
  assert(Object.keys(ex.slots).length===2 && ex.doors.every(d=>!!D.BUILDINGS[ex.slots[D.DOOR_SLOT[d.id]]]),st.name+' 扩建配置不完整');
  const numbers=Object.values(st.neighbors).flat();
  assert(numbers.length===new Set(numbers).size,st.name+' 相邻门面被重复分配');
  for(const k of numbers) assert(st.doors.some(d=>d.number===k),st.name+' 相邻门面不存在');
}

for (const role of D.ROLE_POOL) assert(!!D.ROLE_BASE[role], `候选人岗位 ${role} 不在 ROLE_BASE`);
for (const role of ['店员', '技术员', '理发师', '放映员', '厨师', '店长']) assert(role in D.ROLE_BASE, `缺少岗位 ${role}`);
for (const fad of D.RANDOM_FADS) for (const id of fad.biz) assert(!!D.BIZ[id], `风潮 ${fad.title} 引用了不存在的业态 ${id}`);

for (let i = 1; i < D.FAME_TIERS.length; i++) {
  assert(D.FAME_TIERS[i].min > D.FAME_TIERS[i-1].min, '知名度档位必须递增');
  assert(D.FAME_TIERS[i].bonus > D.FAME_TIERS[i-1].bonus, '知名度加成必须递增');
}
const sizeCount = {small: 0, medium: 0, large: 0};
for (const d of D.STREETS.wutong.doors) sizeCount[d.size]++;
const weight = {small: 1, medium: 1.5, large: 2.5};
const maxShopFame = Object.entries(sizeCount).reduce((sum, [size, n]) => sum + n * 100 * weight[size], 0);
const maxBuildingFame = (D.BUILDINGS.home.bpros + D.BUILDINGS.office.bpros * 2 + D.BUILDINGS.police.bpros) * 0.5;
const maxFame = Math.round(maxShopFame + maxBuildingFame);
const topTier = D.FAME_TIERS[D.FAME_TIERS.length - 1].min;
assert(maxFame >= topTier, `梧桐街满繁荣基础知名度 ${maxFame} 低于最高档门槛 ${topTier}`);

for (const b of biz) {
  for (const size of ['small', 'medium', 'large']) {
    if (b.size !== size) continue;
    assert(D.SIZE_TYPES[size].slots >= 1, `${size} 员工位异常`);
  }
}

if (errors.length) {
  console.error('FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}

console.log('PASS 数据校验');
console.log(`业态：${biz.length} 种 | ` + Object.keys(tierCounts).sort((a,b)=>a-b).map(t => `${t}级 ${tierCounts[t]}`).join('，'));
console.log(`门面：${doorIds.size} 个（梧桐街小铺 ${sizeCount.small} / 中铺 ${sizeCount.medium} / 整栋 ${sizeCount.large}）`);
console.log(`岗位：${Object.keys(D.ROLE_BASE).join('、')}`);
console.log(`知名度：最高档 ${topTier}，梧桐街满繁荣基础值约 ${maxFame}`);
