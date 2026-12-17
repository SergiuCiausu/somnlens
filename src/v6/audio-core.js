// Pure session logic. All intervals are half-open, in milliseconds since start.
function audioCore() {
  const size = 15600, hop = 7680, rate = 16000, model = 'yamnet-1-4d8b4a53';
  const labels = { snore:'Sforăit posibil', cough:'Tuse posibilă', speech:'Voce detectată', other:'Alt sunet' };
  const thresholds = { snore:[.22,.10], cough:[.14,.07], speech:[.38,.22] };
  const fresh = () => ({
    schemaVersion:1, sessionId:crypto.randomUUID(), source:'phone_mic', startedAtUtc:new Date().toISOString(),
    timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', durationMs:0, validAudioMs:0, gaps:[], events:[], open:true
  });
  const demo = () => ({
    schemaVersion:1, sessionId:'demo-001', source:'synthetic', startedAtUtc:'2026-12-16T21:00:00Z',
    timeZone:'Europe/Bucharest', durationMs:60000, validAudioMs:55000,
    gaps:[{startMs:40000,endMs:45000,reason:'input_lost'}],
    events:[[12300,13600,'cough',.81],[20900,28700,'snore',.75],[49200,52100,'speech',.78]]
      .map(([startMs,endMs,label,score],i)=>({id:'e'+(i+1),startMs,endMs,label,score,model:'demo'}))
  });
  const exportData = ({schemaVersion,sessionId,source,startedAtUtc,timeZone,durationMs,validAudioMs,gaps,events}) =>
    ({schemaVersion,sessionId,source,startedAtUtc,timeZone,durationMs,validAudioMs,gaps,
      events:events.map(({id,startMs,endMs,label,score,model})=>({id,startMs,endMs,label,score,model}))});
  function grouping(n, limits=thresholds) {
    const active = new Map();
    function hit(startMs,endMs,label,score,version=model) {
      let e = active.get(label);
      if (!e || startMs-e.endMs > 1500 || e.model !== version) {
        e = {id:'e'+(n.events.length+1),startMs,endMs,label,score,model:version,activeMs:endMs-startMs};
        n.events.push(e);
        active.set(label,e);
      } else {
        e.activeMs += Math.max(0,endMs-Math.max(e.endMs,startMs));
        e.endMs = Math.max(endMs,e.endMs);
        if (score !== null) e.score = Math.max(e.score,score);
      }
      return e;
    }
    function detect(start,end,scores,energy) {
      const found = [];
      for (const [label,[on,off]] of Object.entries(limits)) {
        const last = active.get(label);
        if (scores?.[label] >= (last && last.endMs >= start ? off : on))
          found.push(hit(start,end,label,scores[label]));
      }
      if (!found.length && energy) found.push(hit(start,end,'other',null,'energy-1'));
      return found;
    }
    return {hit,detect,reset:()=>active.clear()};
  }
  function wav(samples) {
    const out = new ArrayBuffer(44+samples.length*2), dv = new DataView(out);
    function tag(i,s) { for(const c of s) dv.setUint8(i++,c.charCodeAt(0)); }
    tag(0,'RIFF'); tag(8,'WAVEfmt '); tag(36,'data');
    for (const [i,v] of [[4,out.byteLength-8],[16,16],[24,rate],[28,2*rate],[40,out.byteLength-44]]) dv.setUint32(i,v,true);
    for (const [i,v] of [[20,1],[22,1],[32,2],[34,16]]) dv.setUint16(i,v,true);
    new Int16Array(out,44).set(samples);
    return out;
  }
  function engine(n, classify, save, clip) {
    const ring = new Int16Array(save ? 22*rate : size), pending = new Map(), group = grouping(n);
    let count=0, next=size, origin=0, floor=null, stopped=false, lastEnd=0;
    n.fallback = !classify;
    function slice(from,to) {
      const out = new Int16Array(to-from);
      for(let i=from;i<to;i++) out[i-from] = ring[i%ring.length];
      return out;
    }
    function windowAt(end) {
      const from=Math.max(0,end-size), input=new Float32Array(size);
      let power=0;
      for(let i=from;i<end;i++) {
        const x=ring[i%ring.length]/32768;
        power+=x*x;
        input[i-from]=x;
      }
      const rms=Math.sqrt(power/(end-from)), energy=floor!==null && rms>Math.max(.003,floor*2.7);
      floor=floor===null ? rms : floor+(rms-floor)*(rms>floor ? .035 : .3);
      let scores;
      try { scores=classify?.(input); } catch { classify=null; n.fallback=true; }
      const startMs=origin+Math.floor(from/16), endMs=origin+Math.floor(end/16);
      for(const e of group.detect(startMs,endMs,scores,energy)) {
        if(save && !e.clip) pending.set(e.id,e);
      }
      lastEnd=end;
    }
    function flush(final) {
      for(const [id,e] of pending) {
        const from=Math.max(origin,e.startMs-2000), to=Math.min(from+20000,e.endMs+3000);
        if(!final && origin+count/16<to) continue;
        pending.delete(id);
        const pcm=slice((from-origin)*16,Math.min(count,(to-origin)*16));
        e.clip=true;
        clip(id,wav(pcm));
      }
    }
    function finishPart() {
      if(count>=1600 && count-lastEnd>=1600) windowAt(count);
      flush(true);
      group.reset();
      ring.fill(0);
      floor=null; next=size; count=lastEnd=0;
    }
    function gap(endMs,reason='input_lost') {
      if(stopped || endMs<=n.durationMs) return;
      finishPart();
      n.gaps.push({startMs:n.durationMs,endMs,reason});
      origin=n.durationMs=endMs;
    }
    function push(pcm) {
      if(stopped) return;
      for(const x of pcm) {
        ring[count++%ring.length]=x;
        if(count===next) { windowAt(count); next+=hop; }
      }
      const end=origin+Math.floor(count/16);
      n.validAudioMs+=end-n.durationMs;
      n.durationMs=end;
      flush(false);
    }
    function stop() {
      if(!stopped) { finishPart(); n.open=false; stopped=true; }
      return n;
    }
    return {push,gap,stop};
  }
  function epochs(n) {
    const out=[];
    let gi=0,ei=0;
    for(let start=0;start<n.durationMs;start+=30000) {
      const end=Math.min(n.durationMs,start+30000);
      while(gi<n.gaps.length && n.gaps[gi].endMs<=start) gi++;
      while(ei<n.events.length && n.events[ei].endMs<=start) ei++;
      let valid=end-start;
      for(let i=gi;i<n.gaps.length && n.gaps[i].startMs<end;i++)
        valid-=Math.min(n.gaps[i].endMs,end)-Math.max(n.gaps[i].startMs,start);
      const state=valid<.8*(end-start)?'Date insuficiente':n.events[ei]?.startMs<end?'Activitate sonoră':'Liniște';
      out.push({start,end,valid,state});
    }
    return out;
  }
  const SleepStageEstimator = { estimate:()=> 'unavailable' };
  return {fresh,demo,exportData,labels,grouping,engine,epochs,wav,model,SleepStageEstimator};
}
const Sounds = audioCore();
if (typeof module !== 'undefined') module.exports = Sounds;
