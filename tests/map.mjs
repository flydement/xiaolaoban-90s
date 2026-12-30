import {test} from './harness.mjs';

// 总平面的规划规则：铺满不重叠、路网连通、间间临街、铺面挨着自己的地标。
test(function cityPlanning(){
  const sides=[[1,0],[-1,0],[0,1],[0,-1]];
  const signatures=new Set();
  const over=['rail','river','canal','green'];
  for(const id of STREET_IDS){
    const plan=STREET_PLANS[id],cell=new Map(),bridges=new Set();
    // 往南的纵街可以跨过老街南边的河、铁路和绿带。
    for(const [x,y,w,h,n] of plan.roads) if(n) for(let j=y;j<Math.min(y+h,plan.heights[0]+1);j++) for(let i=x;i<x+w;i++) bridges.add(i+','+j);
    const put=(kind,x,y,w,h)=>{
      for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++){
        const at=i+','+j;
        assert(i>0 && j>0 && i<=plan.cols && j<=plan.rows,id+kind+' 出界');
        if(over.includes(kind)&&bridges.has(at)) continue;
        assert(!cell.has(at) || (kind==='road' && cell.get(at)==='road'),id+' '+at+' 重叠：'+kind+'/'+cell.get(at));
        cell.set(at,kind);
      }
    };
    for(const road of plan.roads) put('road',...road);
    for(const [kind,...area] of plan.scenery){ assert(SCENERY[kind],kind);put(kind,...area); }
    const final=STREET_LAYOUTS[id][10];
    for(const [key,rect] of Object.entries(final.blocks)) put(key,...rect);
    for(const slot of Object.keys(plan.blocks)){
      const [x,y,w,h]=blockBounds(plan,slot);
      assert.equal(new Set(plan.blocks[slot].slice(2).map(r=>r.split(' ').length)).size,1,id+slot+' 不是矩形');
      for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) if(!cell.has(i+','+j)) cell.set(i+','+j,'yard');
    }
    assert.equal(cell.size,plan.cols*plan.rows,id+' 地图有空洞');
    const roads=[...cell].filter(([,k])=>k==='road').map(([at])=>at),seen=new Set([roads[0]]),queue=[roads[0]];
    while(queue.length){
      const [x,y]=queue.pop().split(',').map(Number);
      for(const [a,b] of sides){
        const at=(x+a)+','+(y+b);
        if(cell.get(at)==='road' && !seen.has(at)){ seen.add(at);queue.push(at); }
      }
    }
    assert.equal(seen.size,roads.length,id+' 路网断开');
    for(const door of final.doors){
      const [x,y,w,h]=final.blocks[door.id];
      let front=false;
      for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) front||=sides.some(([a,b])=>cell.get((i+a)+','+(j+b))==='road');
      assert(front,id+door.name+' 不临街');
      const slot=DOOR_SLOT[door.id],[bx,by,bw,bh]=blockBounds(plan,slot);
      assert(x>=bx && y>=by && x+w<=bx+bw && y+h<=by+bh,id+door.name+' 不在'+slot+'街坊');
    }
    for(const [to,x,y] of plan.exits){
      assert(STREET_PLANS[to].exits.some(e=>e[0]===id),id+' 到 '+to+' 没有回程路牌');
      assert(x>=1 && x+1<=plan.cols && y>=1 && y<=plan.rows);
    }
    signatures.add(JSON.stringify(plan.roads));
    for(const [phase,waiting] of [[0,7],[1,5],[2,3],[3,3],[4,3],[5,3],[6,3],[9,3],[10,0],[11,0]]){
      assert.equal(STREET_LAYOUTS[id][phase].waiting.length,waiting);
      const art=groundArt(id,phase,8,slot=>final.slots[slot]);
      assert(!/NaN|undefined/.test(art),id+' 底图坐标异常');
    }
  }
  assert.equal(signatures.size,STREET_IDS.length,'每条街的路网各不相同');
  console.log('PASS 七街总平面：无空洞重叠、路网连通、722 间铺面间间临街、出口互通');
});

test(function streetLife(){
  state=newState();state.level=10;state.cash=1e9;
  for(const id of STREET_IDS){
    if(!state.streets[id]) openStreet(id);
    selectStreet(id);
    const quiet=busyRoads(id).length;
    state.streets[id].expanded=true;state.streets[id].belt=true;
    Object.assign(state.streets[id],{third:true,south:3});
    assert(busyRoads(id).length>=quiet);
    const html=walkersHTML();
    assert(!/NaN|undefined/.test(html));
    assert.equal(html.includes('train-sprite'),STREET_PLANS[id].scenery.some(s=>s[0]==='rail'));
    assert.equal(html.includes('boat-sprite'),STREET_PLANS[id].scenery.some(s=>s[0]==='river'));
    assert(miniPlan(id).includes('mini-plan'));
    // 小人数量就是客流：总数与人次按 25:1 对得上，路段合计等于全街客流。
    const people=[...html.matchAll(/data-n="(\d+)"/g)].reduce((n,m)=>n+ +m[1],0),total=totalFootTraffic(id);
    assert(Math.abs(people*PERSON_SHARE/total-1)<.08,id+' 小人 '+people+' 客流 '+total);
    assert(Math.abs(roadFlows(id).reduce((n,r)=>n+r.people,0)-total)<=roadFlows(id).length);
    assert.equal(trafficSources(id).reduce((n,s)=>n+s.people,150),total);
  }
  // 同一把尺：人、摩托、小汽车、巴士按真实长度排队。
  const width=art=>+art.match(/\* ([\d.]+)\)/)[1]*STREET_PX;
  const meters=[[bicycleArt(),1.9],[motorbikeArt(),2],[sideCarArt('#000'),4.2],[vanArt(),3.9],[truckArt(),6.2],[busArt(),9.4]];
  for(const [art,real] of meters) assert(Math.abs(width(art)/real/9.5-1)<.12,width(art)+'px / '+real+'m');
  state.day=2;const weekday=walkersHTML().length;state.ui.flow=true;
  assert(flowMapHTML().includes('<path')&&mapHeadHTML().includes('flow-note'));
  state.ui.flow=false;assert.equal(flowMapHTML(),'');assert(weekday);
  const s=businessPlan(DOOR_INDEX['wutong-1']||STREETS.wutong.doors[0],BIZ.wenjudian).shop;state.shops.push(s);
  assert(shopCustomers(s)>0&&patronsHTML(s,shopCustomers(s)).includes('patrons'));
  assert.equal(patronsHTML(s,0),'');
  console.log('PASS 行人车辆只走通车路段，火车与江船按街景出现');
});
