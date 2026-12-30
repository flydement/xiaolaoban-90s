'use strict';

// 只在玩家主动打开声音后，合成短促的按键、收银与传呼声。
let audioCtx=null;
function playCue(type){
  if(!state?.ui.sound || !audioCtx || audioCtx.state!=='running') return;
  const notes={pager:[1318,0,1318,0,988,1318],sms:[1568,1568,0,1568,1568],chord:[659,784,988,1175,988,1319],coin:[784,1047,1568],button:[698,880],tune:[392,523,659,587,523,784,659,523]};
  (notes[type]||notes.button).forEach((freq,i)=>{
    if(!freq) return;
    const t=audioCtx.currentTime+i*.085;
    const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
    osc.type=type==='pager'?'square':'triangle';
    osc.frequency.value=freq;
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(type==='pager' ? .025:.09,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.08);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);osc.stop(t+.09);
  });
}
async function startSound(preview=false){
  if(!state.ui.sound && !preview) return;
  try{
    audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==='suspended') await audioCtx.resume();
  }catch(e){
    state.ui.sound=false;
    toast('当前浏览器无法播放提示音','warn');
  }
}

// 用户点击试听才响，不改提示音开关，切台时立即停止上一段。
let previewTrack=null,previewToken=0;
function stopProgram(){
  previewToken++;
  if(previewTrack){previewTrack.disconnect();previewTrack=null;}
}
async function playProgram(i){
  if(!PROGRAMS[i]) return;
  stopProgram();
  const token=previewToken;
  await startSound(true);
  if(token!==previewToken || !audioCtx || audioCtx.state!=='running') return;
  previewTrack=audioCtx.createGain();
  previewTrack.gain.value=.1;
  previewTrack.connect(audioCtx.destination);
  const tick=[.15,.135,.21][i];
  PROGRAMS[i].notes.forEach((f,n)=>{
    if(!f) return;
    const t=audioCtx.currentTime+.015+n*tick;
    for(const shift of [1,.5]){
      const osc=audioCtx.createOscillator(),v=audioCtx.createGain();
      osc.type=shift===1?'triangle':'sine';
      osc.frequency.value=f*shift;
      v.gain.setValueAtTime(.001,t);
      v.gain.exponentialRampToValueAtTime(shift===1 ? .72:.38,t+.012);
      v.gain.exponentialRampToValueAtTime(.001,t+tick*1.28);
      osc.connect(v).connect(previewTrack);osc.start(t);osc.stop(t+tick*1.3);
    }
  });
}
