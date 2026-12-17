// A dedicated worker runs the model and owns the circular PCM buffer.
function nightWorker() {
  const core=audioCore();
  let n, engine, classify, lastCheckpoint=0, clips=[];
  async function load(data) {
    const unpack=async key=>{
      const bytes=Uint8Array.from(atob(data[key]),c=>c.charCodeAt(0));
      return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    };
    const blob=(bytes,type='text/javascript')=>URL.createObjectURL(new Blob([bytes],{type}));
    self.exports={};
    importScripts(blob(await unpack('runtime')));
    const mp=self.exports.AudioClassifier;
    delete self.exports;
    const c=await mp.createFromOptions({
      wasmLoaderPath:blob(await unpack('loader')), wasmBinaryPath:blob(await unpack('wasm'),'application/wasm')
    },{baseOptions:{modelAssetBuffer:await unpack('model')},categoryAllowlist:['Snoring','Cough','Speech']});
    return input=>{
      const items=c.classify(input,16000)[0].classifications[0].categories;
      const score=name=>items.find(c=>c.categoryName===name)?.score || 0;
      return {cough:score('Cough'),snore:score('Snoring'),speech:score('Speech')};
    };
  }
  function checkpoint(done=false) {
    postMessage({night:n,clips,done},clips.map(c=>c.wav));
    clips=[]; lastCheckpoint=n.durationMs;
  }
  self.onmessage=async({data:d})=>{
    if(d.stamp) { n.startedAtUtc=d.stamp; return; }
    if(d.start) {
      n=d.start;
      try { classify=await load(d.assets); } catch(err) { console.warn('YAMNet',err.message); }
      engine=core.engine(n,classify,d.save,(id,wav)=>clips.push({id,wav}));
      postMessage({ready:true,fallback:n.fallback});
    } else if(d.pcm) {
      if(d.at>n.durationMs) engine.gap(d.at,d.reason);
      engine.push(d.pcm);
      if(clips.length || n.durationMs-lastCheckpoint>=10000) checkpoint();
      postMessage({ack:true});
    } else if(d.stop) {
      if(d.elapsed>n.durationMs) engine.gap(d.elapsed,d.reason);
      n.issue=d.issue;
      engine.stop();
      checkpoint(true);
    }
  };
}

// Credits bound queued audio even if a background tab is throttled.
function captureWorklet() {
  class Capture extends AudioWorkletProcessor {
    constructor() {
      super(); this.credits=32; this.buf=new Int16Array(1920); this.i=0;
      this.port.onmessage=e=>{
        if(e.data==='stop') { this.send(); this.port.postMessage({done:true}); }
        else this.credits++;
      };
    }
    send() {
      if(this.i && this.credits>0) {
        this.credits--;
        const pcm=this.buf.slice(0,this.i);
        this.port.postMessage({pcm,frame:currentFrame},[pcm.buffer]);
      }
      this.i=0;
    }
    process(inputs) {
      const row=inputs[0]?.[0];
      if(row) for(const x of row) {
        this.buf[this.i++]=Math.max(-32768,Math.min(32767,Math.round(x*32768)));
        if(this.i===this.buf.length) this.send();
      }
      return true;
    }
  }
  registerProcessor('somnlens',Capture);
}

const AudioStore=(()=>{
  let db;
  const result=r=>new Promise((resolve,reject)=>{
    r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error);
  });
  async function open() {
    if(db) return;
    const r=indexedDB.open('somnlens-audio',1);
    r.onupgradeneeded=()=>{
      r.result.createObjectStore('nights',{keyPath:'sessionId'});
      r.result.createObjectStore('clips');
    };
    db=await result(r);
  }
  function update(fn) {
    return new Promise((ok,fail)=>{
      const tx=db.transaction(['nights','clips'],'readwrite');
      tx.oncomplete=ok;
      tx.onabort=()=>fail(tx.error);
      try { fn(tx.objectStore('nights'),tx.objectStore('clips')); }
      catch(e) { tx.abort(); fail(e); }
    });
  }
  const key=(n,e)=>n.sessionId+'/'+e.id;
  const all=()=>result(db.transaction('nights').objectStore('nights').getAll());
  async function prune(days=7) {
    const nights=await all();
    for(const n of nights) {
      if(Date.parse(n.startedAtUtc)<Date.now()-days*86400000 && n.events.some(e=>e.clip))
        await update((a,b)=>{
          for(const e of n.events) { b.delete(key(n,e)); delete e.clip; delete e.bytes; }
          a.put(n);
        });
    }
  }
  const bytes=async()=> (await all()).reduce((s,n)=>s+n.events.reduce((v,e)=>v+(e.bytes||0),0),0);
  return {open,all,prune,bytes,
    get:(n,e)=>result(db.transaction('clips').objectStore('clips').get(key(n,e))),
    put:(n,clips=[])=>update((a,b)=>{
      a.put(n);
      for(const c of clips) b.put(new Blob([c.wav],{type:'audio/wav'}),key(n,c));
    }),
    remove:(n,event)=>update((a,b)=>{
      if(event) { b.delete(key(n,event)); delete event.clip; delete event.bytes; a.put(n); }
      else { for(const e of n.events) b.delete(key(n,e)); a.delete(n.sessionId); }
    }),
    wipe:async()=>{ await open(); await update((a,b)=>{ a.clear(); b.clear(); }); }
  };
})();

async function browserCapture({save,test,update,complete,days,limit}) {
  if(!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode)
    throw Error('Microfonul necesită HTTPS sau localhost și un browser cu AudioWorklet.');
  let stream,worker,ctx,node,stopping=false,ended=false,finishing=false,timer,timeout,started,finish,release;
  const n=Sounds.fresh(), held=new Promise(resolve=>release=resolve);
  const objectURL=js=>URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
  const exit=()=>{
    if(!ended) {
      close();
      addEventListener('pageshow',()=>complete(null,'Sesiune întreruptă. Verifică ultima salvare în jurnal.'),{once:true});
    }
  };
  function close() {
    removeEventListener('pagehide',exit);
    ended=true;
    clearTimeout(timer); clearTimeout(timeout);
    stream?.getTracks().forEach(t=>t.stop());
    node?.disconnect(); ctx?.close(); worker?.terminate(); release();
  }
  try {
    if(navigator.locks) await new Promise((ok,no)=>navigator.locks.request('somnlens-mic',{ifAvailable:true},lock=>{
      if(!lock) { no(Error('Microfonul este folosit într-o altă filă.')); return; }
      ok(); return held;
    }).catch(no));
    addEventListener('pagehide',exit);
    ctx=new AudioContext({sampleRate:16000});
    if(ctx.sampleRate!==16000) throw Error('Browserul nu poate furniza semnal la 16 kHz.');
    const ready=ctx.resume();
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:false,autoGainControl:false,noiseSuppression:false}});
    if(ended) { stream.getTracks().forEach(t=>t.stop()); throw Error('Sesiune închisă.'); }
    await ready;
    const track=stream.getAudioTracks()[0];
    const url='data:text/javascript;charset=utf-8,'+encodeURIComponent('('+captureWorklet+')()');
    await ctx.audioWorklet.addModule(url);

    node=new AudioWorkletNode(ctx,'somnlens',{channelCount:1,channelCountMode:'explicit'});
    let bytes=0,failed=false,queue=Promise.resolve(),backlog=0;
    const saved=new Map();
    if(!test) {
      await AudioStore.open();
      await AudioStore.prune(days);
      bytes=await AudioStore.bytes();
      const workerURL=objectURL(audioCore+'\n('+nightWorker+')()');
      worker=new Worker(workerURL);
      URL.revokeObjectURL(workerURL);
      await new Promise((ok,no)=>{
        timeout=setTimeout(()=>no(Error('Inițializarea analizei a expirat.')),20000);
        worker.onerror=()=>no(Error('Nu am putut porni analiza.'));
        worker.onmessage=({data})=>{ if(data.ready) { clearTimeout(timeout); n.fallback=data.fallback; ok(); } };
        worker.postMessage({start:n,save,assets:JSON.parse($('#audio-assets')?.textContent||'{}')});
      });
      n.startedAtUtc=new Date().toISOString();
      await AudioStore.put(n);
      worker.postMessage({stamp:n.startedAtUtc});
    }
    let at=0,previousFrame,muted=false,drop=false,issue;
    started=performance.now();
    const elapsed=()=>Math.round(performance.now()-started);
    finish=()=>{
      if(ended || finishing) return;
      finishing=true;
      clearTimeout(timer);
      stream.getTracks().forEach(t=>t.stop());
      node.disconnect();
      if(test) { close(); complete(null,issue); return; }
      worker.postMessage({stop:true,elapsed:elapsed()-at>200?elapsed():at,reason:'input_lost',issue});
    };
    function stop(why) {
      if(stopping || ended) return;
      stopping=true; issue=why;
      node.port.postMessage('stop');
      clearTimeout(timer); timer=setTimeout(finish,350);
    }
    track.onended=()=>stop('Acces revocat sau microfon deconectat.');
    muted=track.muted;
    track.onmute=()=>{muted=true; update({durationMs:elapsed(),level:0,paused:true,test});};
    track.onunmute=()=>{muted=false;};
    const ack=()=>node.port.postMessage('ack');
    if(worker) {
      worker.onerror=()=>{ close(); complete(null,'Analiza s-a întrerupt. Verifică ultima salvare în jurnal.'); };
      worker.onmessage=({data})=>{
        if(data.ack) { ack(); return; }
        backlog++;
        queue=queue.then(async()=>{
          const {night,clips,done}=data;
          const keep=[];
          for(const c of clips) {
            if(failed || bytes+c.wav.byteLength>limit) { failed=true; continue; }
            saved.set(c.id,c.wav.byteLength); bytes+=c.wav.byteLength; keep.push(c);
          }
          function sync() {
            for(const e of night.events) {
              e.bytes=saved.get(e.id); e.clip=!!e.bytes;
            }
            night.full=failed;
          }
          sync();
          try { await AudioStore.put(night,keep); }
          catch {
            failed=true;
            for(const c of keep) saved.delete(c.id);
            sync();
            try { await AudioStore.put(night); } catch { night.unsaved=true; }
          }
          n.fallback=night.fallback;
          backlog--;
          if(done) { close(); complete(night); }
        });
      };
    }
    node.port.onmessage=({data})=>{
      if(data.done) return finish();
      const {pcm,frame}=data;
      if(muted || backlog>=3) {
        drop=true;
        update({durationMs:elapsed(),level:0,paused:true,test,full:failed,fallback:n.fallback});
        ack(); return;
      }
      let power=0;
      for(const x of pcm) power+=x*x;
      const rms=Math.sqrt(power/pcm.length)/32768;
      if(worker) {
        const skipped=previousFrame==null?0:Math.max(0,(frame-previousFrame-pcm.length)/16);
        const wall=elapsed()-pcm.length/16;
        const start=Math.max(at+skipped,wall-at>300?wall:at);
        previousFrame=frame;
        at=start+pcm.length/16;
        worker.postMessage({pcm,at:Math.floor(start),reason:drop||skipped?'dropped':'input_lost'},[pcm.buffer]);
        drop=false;
      } else ack();
      update({durationMs:elapsed(),level:rms,full:failed,fallback:n.fallback,test});
    };
    ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination);
    update({durationMs:0,level:0,test,paused:track.muted,fallback:n.fallback});
    if(track.readyState!=='live') stop('Microfon deconectat.');
    else if(test) timer=setTimeout(()=>stop(),4000);
    return ()=>stop();
  } catch(e) { close(); throw e; }
}
