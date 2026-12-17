// Standalone reader for the v6 dashboard. It never writes to the SpO₂ event list.
function readAudio(input) {
  const n=typeof input==='string'?JSON.parse(input):input;
  const check=(ok,name)=>{ if(!ok) throw new Error('Invalid audio session: '+name); };
  const keys=(obj,names)=>check(obj && typeof obj==='object' &&
    Object.keys(obj).sort().join(' ')===names.split(' ').sort().join(' '),'keys');
  keys(n,'schemaVersion sessionId source startedAtUtc timeZone durationMs validAudioMs gaps events');
  const id=s=>typeof s==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(s);
  check(n.schemaVersion===1 && id(n.sessionId),'version/id');
  check(['synthetic','phone_mic'].includes(n.source),'source');
  check(typeof n.startedAtUtc==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,9})?Z$/.test(n.startedAtUtc)
    && Number.isFinite(Date.parse(n.startedAtUtc)) && new Date(n.startedAtUtc).toISOString().slice(0,19)===n.startedAtUtc.slice(0,19),'UTC');
  check(typeof n.timeZone==='string','zone');
  new Intl.DateTimeFormat('ro',{timeZone:n.timeZone});
  check(Number.isSafeInteger(n.durationMs) && n.durationMs>=0 && Array.isArray(n.events) && Array.isArray(n.gaps),'duration');
  function interval(e,from) {
    check(Number.isSafeInteger(e.startMs) && Number.isSafeInteger(e.endMs) &&
      e.startMs>=from && e.startMs<e.endMs && e.endMs<=n.durationMs,'interval');
  }
  let end=0,covered=n.durationMs;
  for(const g of n.gaps) {
    keys(g,'startMs endMs reason');
    interval(g,end);
    check(['input_lost','dropped','interrupted'].includes(g.reason),'gap');
    end=g.endMs; covered-=end-g.startMs;
  }
  check(covered===n.validAudioMs,'coverage');
  const ids=new Set();
  let gi=0,start=0;
  for(const e of n.events) {
    keys(e,'id startMs endMs label score model');
    interval(e,start);
    start=e.startMs;
    check(id(e.id)&&!ids.has(e.id),'duplicate id');
    ids.add(e.id);
    check(['snore','cough','speech','other'].includes(e.label),'label');
    check(e.score===null || Number.isFinite(e.score)&&e.score>=0&&e.score<=1,'score');
    check(n.source==='synthetic'?e.model==='demo':typeof e.model==='string' && /^[a-zA-Z][\w.-]*-\d[\w.-]*$/.test(e.model),'model');
    while(gi<n.gaps.length && n.gaps[gi].endMs<=start) gi++;
    check(gi===n.gaps.length || e.endMs<=n.gaps[gi].startMs,'event in gap');
  }
  return n;
}

function audioTrack(input,night,{confirmedOffsetMs,commonClock=false}={}) {
  const n=readAudio(input);
  const simulation=['demo','sim'].includes(night.source);
  if(simulation!==(n.source==='synthetic')) throw Error('Cannot combine simulated and real nights');
  const delta=confirmedOffsetMs??(commonClock?Date.parse(n.startedAtUtc)-night.start:null);
  if(!Number.isSafeInteger(delta)) return null;
  return n.events.flatMap(e=>{
    const second=Math.floor((e.startMs+delta)/1000);
    if(second<0 || second>=night.n) return [];
    const pos=night.pos.find(p=>p.from<=second && p.to>second)?.p;
    const value=x=>Number.isFinite(x)?x:null;
    return [{...e,second,position:pos && pos!=='necunoscut'?pos:null,spo2:value(night.spo2[second]),hr:value(night.hr[second])}];
  });
}
if(typeof module!=='undefined') module.exports={readAudio,audioTrack};
