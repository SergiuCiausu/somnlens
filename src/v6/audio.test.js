const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const A=require('./audio-core.js'), C=require('./core.js');
const {readAudio,audioTrack}=require('./audio-import.js');
const example=JSON.parse(fs.readFileSync(__dirname+'/../../docs/audio-session.v1.example.json'));
const samples=(ms,v=0)=>new Int16Array(ms*16).fill(v);

test('demo matches the dashboard contract',()=>{
  assert.deepEqual(readAudio(example),A.demo());
  assert.equal(A.SleepStageEstimator.estimate(), 'unavailable');
  assert.equal(A.epochs(example)[1].valid,25000);
});
test('reject invalid gaps, duplicate ids, private data and unversioned models',()=>{
  for(const change of [
    n=>n.events[0].endMs=41000,n=>n.events[0].id='e2',n=>n.events.reverse(),
    n=>n.gaps.push(n.gaps[0]),n=>n.validAudioMs++,n=>n.events[0].file='/private',
    n=>n.durationMs=14000,n=>n.events[1].score=1.1,n=>n.source='phone_mic',n=>n.events[0].model='yamnet',
    n=>n.events[0].startMs=n.events[0].endMs,n=>n.startedAtUtc='2025-02-31T23:15:00Z'
  ]) {
    const n=structuredClone(example); change(n); assert.throws(()=>readAudio(n));
  }
});
test('v6 import → analyse → isolated audio track with explicit offset',()=>{
  const csv=['second,spo2,position',...Array.from({length:60},(_,s)=>s+',96,spate')].join('\n');
  const raw=C.importCSV(csv,Date.parse(example.startedAtUtc)-2000).rec;
  const night=C.analyse({...raw,source:'sim'});
  const before=JSON.stringify(night);
  assert.equal(audioTrack(example,night),null);
  const a=audioTrack(example,night,{confirmedOffsetMs:2000});
  assert.equal(a[0].second,14);
  assert.equal(a[0].position,'spate');
  assert.equal(a[0].hr,null);
  assert.equal(a[0].spo2,96);
  assert.deepEqual(a,audioTrack(example,night,{commonClock:true}));
  assert.equal(JSON.stringify(night),before);
  assert.throws(()=>audioTrack(example,C.analyse(raw),{commonClock:true}));
});
test('overlap, hysteresis, class separation, union, reset',()=>{
  const n=A.fresh(), g=A.grouping(n);
  for(const t of [0,480,960]) g.detect(t,t+975,{snore:t?.11:.75,cough:t===480?.4:0},false);
  assert.equal(n.events.length,2);
  assert.equal(n.events[0].activeMs,1935);
  g.hit(3435,4000,'snore',.4);
  assert.equal(n.events[0].activeMs,2500);
  g.reset(); g.hit(4100,5200,'snore',.9);
  assert.equal(n.events.length,3);
});
test('long episode, cap, gap, partial final clip, idempotent stop',()=>{
  const n=A.fresh(), clips=[];
  const engine=A.engine(n,()=>({snore:.8}),true,(_,wav)=>clips.push(wav.byteLength));
  for(let i=0;i<60;i++) engine.push(samples(1000));
  engine.gap(60500); engine.push(samples(400)); engine.stop(); engine.stop();
  assert.deepEqual(clips,[640044,12844]);
  assert.equal(n.validAudioMs,60400);
  assert.equal(n.events.length,2);
  assert(n.events[0].endMs>59000);
  assert(!JSON.stringify(readAudio(A.exportData(n))).includes('clip'));
});
test('silence, constant noise, relative energy, no PCM when disabled',()=>{
  for(const value of [0,1000]) {
    const n=A.fresh(),e=A.engine(n,null,false,()=>assert.fail('audio leaked'));
    e.push(samples(3000,value)); assert.equal(n.events.length,0);
    e.push(samples(500,10000)); e.stop();
    assert.equal(n.fallback,true); assert.equal(n.events[0].label,'other'); assert.equal(n.events[0].score,null);
  }
});
test('epoch coverage accounts for gaps and partial intervals',()=>{
  const n=A.fresh(),e=A.engine(n,null,false,()=>assert.fail());
  e.push(samples(30000)); e.gap(60000); e.push(samples(3000)); e.stop();
  assert.deepEqual(A.epochs(n).map(x=>x.state),['Liniște','Date insuficiente','Liniște']);
});
