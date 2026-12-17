import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../js/data.js');

const errors = [];
function assert(cond, msg){ if(!cond) errors.push(msg); }

const biz = Object.values(D.BIZ);
const tierCounts = {};
for (const b of biz) tierCounts[b.tier] = (tierCounts[b.tier] || 0) + 1;

assert(biz.length === 27, `业态数量应为 27，实际 ${biz.length}`);
for (let t = 1; t <= 5; t++) assert(tierCounts[t] > 0, `缺少 ${t} 级业态`);
for (let lv = 1; lv <= 5; lv++) assert(!!D.LEVELS[lv], `缺少等级 ${lv} 配置`);

for (const b of biz) {
  assert(b.id && b.name, '业态缺少 id/name');
  assert(!!D.SIZE_TYPES[b.size], `${b.name} 的规格 ${b.size} 未定义`);
  assert(b.build > 0 && b.traffic > 0 && b.conv > 0 && b.price > 0, `${b.name} 数值必须为正`);
  assert(b.conv <= 1, `${b.name} 转化率应 ≤ 1`);
  assert(b.basePros > 0, `${b.name} 缺少基础繁荣度`);
  assert(!!b.icon && /^#/.test(b.color || ''), `${b.name} 缺少图标或颜色`);
  assert(b.tier >= 1 && b.tier <= 5, `${b.name} 等级越界`);
  for (const [bid, rate] of Object.entries(b.adapt)) {
    assert(!!D.BUILDINGS[bid], `${b.name} 适配了不存在的建筑 ${bid}`);
    assert(rate > 0 && rate <= 2, `${b.name} 对 ${bid} 的适配倍率不合理: ${rate}`);
  }
  if (b.special) assert(!!D.ROLE_BASE[b.special], `${b.name} 特殊岗位 ${b.special} 不在 ROLE_BASE`);
}

const doorIds = new Set(D.DOORS.map(d => d.id));
assert(doorIds.size === D.DOORS.length, '门面 id 重复');
for (const d of D.DOORS) {
  assert(!!D.SIZE_TYPES[d.size], `门面 ${d.name} 规格未定义`);
  if (D.DOOR_SLOT[d.id]) assert(!!D.BUILDINGS[D.DOOR_SLOT[d.id]] || D.DOOR_SLOT[d.id] === 'slotA', `门面 ${d.name} 相邻槽位无效`);
}
for (const id of Object.keys(D.DOOR_SLOT)) assert(doorIds.has(id), `DOOR_SLOT 指向不存在的门面 ${id}`);
assert(D.DOORS.some(d => d.size === 'small') && D.DOORS.some(d => d.size === 'medium') && D.DOORS.some(d => d.size === 'large'), '门面规格不全');
assert(D.DOORS.filter(d => d.size === 'large').length === 1, '应恰好有 1 个整栋门面');

for (const role of D.ROLE_POOL) assert(!!D.ROLE_BASE[role], `候选人岗位 ${role} 不在 ROLE_BASE`);
for (const role of ['店员', '技术员', '理发师', '放映员', '厨师', '店长']) assert(role in D.ROLE_BASE, `缺少岗位 ${role}`);
for (const fad of D.RANDOM_FADS) for (const id of fad.biz) assert(!!D.BIZ[id], `风潮 ${fad.title} 引用了不存在的业态 ${id}`);

for (let i = 1; i < D.FAME_TIERS.length; i++) {
  assert(D.FAME_TIERS[i].min > D.FAME_TIERS[i-1].min, '知名度档位必须递增');
  assert(D.FAME_TIERS[i].bonus > D.FAME_TIERS[i-1].bonus, '知名度加成必须递增');
}
const sizeCount = {small: 0, medium: 0, large: 0};
for (const d of D.DOORS) sizeCount[d.size]++;
const weight = {small: 1, medium: 1.5, large: 2.5};
const maxShopFame = Object.entries(sizeCount).reduce((sum, [size, n]) => sum + n * 100 * weight[size], 0);
const maxBuildingFame = (D.BUILDINGS.home.bpros + D.BUILDINGS.office.bpros * 2 + D.BUILDINGS.police.bpros) * 0.5;
const maxFame = Math.round(maxShopFame + maxBuildingFame);
const topTier = D.FAME_TIERS[D.FAME_TIERS.length - 1].min;
assert(maxFame >= topTier, `全街最大知名度 ${maxFame} 低于最高档门槛 ${topTier}`);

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
console.log(`业态：${biz.length} 种 | ` + Object.keys(tierCounts).sort().map(t => `${t}级 ${tierCounts[t]}`).join('，'));
console.log(`门面：${D.DOORS.length} 个（小铺 ${sizeCount.small} / 中铺 ${sizeCount.medium} / 整栋 ${sizeCount.large}）`);
console.log(`岗位：${Object.keys(D.ROLE_BASE).join('、')}`);
console.log(`知名度：最高档 ${topTier}，单街理论上限约 ${maxFame}`);
console.log('示例基准日流水（环境系数 1.0）：');
for (const b of biz) {
  const baseline = b.traffic * b.conv * b.price;
  console.log(`  Lv.${b.tier} ${b.name.padEnd(6, '　')} 建店 ¥${String(b.build).padStart(6)}  基准日流水约 ¥${Math.round(baseline)}`);
}
