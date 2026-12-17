// Standalone audio route inside SomnLens 6. The kit's oxygen events stay in Core.
const NightAudio=(()=>{
  const host=window.SomnHost, {labels}=Sounds;
  const clocks=new Map();
  function time(n,ms=0) {
    if(!clocks.has(n.timeZone)) clocks.set(n.timeZone,new Intl.DateTimeFormat('ro-RO',{
      timeZone:n.timeZone,hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'
    }));
    return clocks.get(n.timeZone).format(Date.parse(n.startedAtUtc)+ms);
  }
  const date=n=>new Date(n.startedAtUtc).toLocaleDateString('ro-RO',{day:'numeric',month:'long',timeZone:n.timeZone});
  const seconds=ms=>(ms/1000).toLocaleString('ro-RO',{maximumFractionDigits:2})+' s';
  const status=()=>JSON.parse(host.state());
  const message='Microfonul este blocat. Permite accesul din setările aplicației sau încearcă demo-ul.';
  let root, stop, poll, pending=false, player, mediaURL, save=false, days=7, limit=100, peak=0;
  function preferences() {
    try {
      const prefs=JSON.parse(localStorage.getItem('audio-retention')||'{}');
      if([1,7,30].includes(prefs.days)) days=prefs.days;
      if([25,100,250].includes(prefs.limit)) limit=prefs.limit;
    } catch { /* The ephemeral view still works when storage is disabled. */ }
  }
  function remember() {
    try { localStorage.setItem('audio-retention',JSON.stringify({days,limit})); }
    catch { toast('Setările sunt valabile doar acum.'); }
  }
  function resetPlayer() {
    player?.pause(); player=null;
    if(mediaURL) URL.revokeObjectURL(mediaURL);
    mediaURL=null;
  }
  function leave() {
    resetPlayer();
    root=null;
    if(stop) stop();
  }
  function shell(content,dark=true) {
    if(!root) return;
    resetPlayer();
    theme(dark);
    root.innerHTML=`<section class="sound ${dark?'dusk':'morning'}">
      <div class="sound-top"><a class="logo" href="#sus">${LOGO}SomnLens</a>
      ${pending?'':`<button class="btn" data-back>${dark||DEMO?'Înapoi':'Jurnal audio'} ${I('chev',16)}</button>`}</div>${content}</section>`;
    const back=$('[data-back]',root);
    if(back) back.onclick=()=>dark||DEMO?nav(S.seen?'azi':'sus'):home();
    scrollTo({top:0,behavior:'instant'});
  }
  async function historyRows() {
    if(DEMO) return [];
    if(host) return JSON.parse(host.sessions(days));
    await AudioStore.open();
    await AudioStore.prune(days);
    return AudioStore.all();
  }
  async function home(note='') {
    if(DEMO) return report(Sounds.demo());
    shell(`<div class="sound-grid">
      <div class="sound-intro">
        <div class="sound-orb" aria-hidden="true"><canvas></canvas></div>
        <h1>Sunetele nopții</h1>
        <p>Pune telefonul pe noptieră, cu microfonul liber.</p>
        <button class="btn" data-test>${I('wave')} Testează microfonul · 4 s</button>
      </div>
      <div class="stack">
        <div class="card audio-choice">
          <div class="ch"><h3>${I('moon')} Doar cu telefonul</h3><span class="sm">Gratuit · offline</span></div>
          <p>Analiza se face pe dispozitiv. Microfonul poate capta și alte persoane. Cere acordul tuturor celor din cameră.</p>
          <label class="save-switch"><span>Salvează fragmente audio</span><input type="checkbox" role="switch" data-save ${save?'checked':''}></label>
          <p class="sm" data-policy></p>
          <details data-settings ${save?'':'hidden'}><summary>Limite de stocare</summary>
          <div class="row"><label>Zile <select data-days>${[1,7,30].map(v=>`<option ${v===days?'selected':''}>${v}</option>`).join('')}</select></label>
          <label>MB <select data-limit>${[25,100,250].map(v=>`<option ${v===limit?'selected':''}>${v}</option>`).join('')}</select></label></div></details>
          ${host?'':'<p class="sm">Ține pagina deschisă. Browserul poate întrerupe analiza la blocarea ecranului.</p>'}
          <p data-note role="status" ${note?'':'hidden'}>${esc(note)}</p>
          <button class="btn pri" data-begin>${I('mic',20)} Începe noaptea</button>
        </div>
        <button class="btn" data-try>Încearcă o noapte demonstrativă ${I('right')}</button>
      </div></div><div class="stack" data-archive></div>`);
    Art.orb($('.sound-orb canvas',root),2,{px:300});
    const box=$('[data-archive]',root);
    const policy=()=>{
      $('[data-settings]',root).hidden=!save;
      $('[data-policy]',root).textContent=save?
        `Până la 20 s pe fragment. Se șterg la deschiderea jurnalului după ${days} zile. Limita totală este de ${limit} MB.`:
        'Păstrăm doar orele, duratele și etichetele. Nu salvăm înregistrări.';
    };
    policy();
    $('[data-save]',root).onchange=e=>{ save=e.target.checked; policy(); };
    $('[data-days]',root).onchange=e=>{ days=+e.target.value; remember(); policy(); };
    $('[data-limit]',root).onchange=e=>{ limit=+e.target.value; remember(); policy(); };
    $('[data-try]',root).onclick=()=>report(Sounds.demo());
    $('[data-begin]',root).onclick=()=>start(false);
    $('[data-test]',root).onclick=()=>start(true);
    try {
      const nights=(await historyRows()).sort((a,b)=>b.startedAtUtc.localeCompare(a.startedAtUtc));
      if(!nights.length || !box.isConnected) return;
      box.innerHTML=`<h2>Jurnal audio</h2>`+nights.map(n=>`<button class="card history-row">
        ${I('moon')}<span>${date(n)} · ${time(n)}<small>${n.open?'Sesiune întreruptă · ':''}${hms(n.durationMs/1000)} · ${n.events.length} sunete</small></span>${I('chev')}</button>`).join('');
      $$('button',box).forEach((b,i)=>b.onclick=()=>report(nights[i]));
    } catch { box.textContent='Nu am putut deschide jurnalul. Verifică spațiul și permisiunea de stocare.'; }
  }
  function update(s) {
    if(!root || !$('[data-clock]',root)) return;
    peak=Math.max(peak,s.level||0);
    $('[data-clock]',root).textContent=hms(s.durationMs/1000);
    $('[data-level]',root).value=Math.min(1,Math.sqrt(s.level||0)*2.5);
    $('[data-mic]',root).textContent=s.paused?'Fără semnal':s.test?'Test microfon':'Microfon activ';
    $('[data-info]',root).textContent=[s.test?'Testul nu se salvează.':s.saving?'Fragmente activate':'Doar metadate',
      s.full?'Spațiu insuficient. Analiza continuă fără fragmente.':'',
      s.fallback?'Model indisponibil. Doar activitate sonoră neclasificată.':'',
      s.notice||''].filter(Boolean).join(' · ');
    $('[data-end]',root).disabled=false;
  }
  function complete(n,why) {
    clearInterval(poll);
    const testing=$('[data-testing]')!=null;
    stop=null; pending=false;
    if(!root) return;
    if(n) { save=false; report(n); }
    else home(why || (testing?(peak>.001?'Am recepționat sunet.':'Nivel foarte scăzut. Verifică microfonul.'):''));
  }
  async function start(test,reconnect=false) {
    if(pending) return;
    pending=true; peak=0;
    shell(`<div class="listening" ${test?'data-testing':''}>
      <span class="pill" data-mic>Pregătim microfonul…</span><h1 data-clock>00:00:00</h1>
      <label>Nivel sonor <meter data-level min="0" max="1" value="0"></meter></label>
      <p class="sm" role="status" data-info></p><button class="btn pri" data-end disabled>Oprește</button></div>`);
    $('[data-end]',root).onclick=e=>{ e.currentTarget.disabled=true; stop?.(); };
    try {
      if(host) {
        if(!reconnect) host.start(save&&!test,test,days,limit);
        stop=()=>host.stop();
        poll=setInterval(()=>{
          const s=status();
          if(s.running) { if(!s.pending) update(s); return; }
          const night=s.id && JSON.parse(host.sessions(days))?.find(n=>n.sessionId===s.id);
          complete(night,s.error || (s.id && !night?'Raport indisponibil. Verifică spațiul de stocare.':''));
        },250);
      } else {
        stop=await browserCapture({save,test,update:s=>update({...s,saving:save}),complete,days,limit:limit*1000000});
        if(!root) stop();
      }
    } catch(e) { complete(null,e.name==='NotAllowedError'?message:'Nu am putut porni analiza. '+e.message); }
  }
  function demoSignal(ms) {
    const s=Math.floor(ms/1000);
    return [s<18?'stânga':s<44?'spate':'dreapta',Math.round(61+3*Math.sin(s/4)),Math.round(97+Math.cos(s/5))];
  }
  function sensorLanes() {
    const trace=(name,index,lo,hi,color)=>{
      const points=Array.from({length:60},(_,s)=>s+','+(24-(demoSignal(s*1000)[index]-lo)*21/(hi-lo))).join(' ');
      return `<div class="signal-line"><span>${name}</span><svg viewBox="0 0 60 28" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="${points}" fill="none" stroke="${color}" vector-effect="non-scaling-stroke" stroke-width="2"/></svg></div>`;
    };
    return `<div class="sensor-lanes" aria-label="Semnale simulate pe cele 60 de secunde">
      <div class="sim-pos"><span>Stânga</span><span>Spate</span><span>Dreapta</span></div>
      ${trace('Puls',1,57,65,'var(--s2)')}${trace('SpO₂',2,95,99,'var(--s1)')}
      <i data-cursor hidden></i></div>`;
  }
  function report(n) {
    const demo=n.source==='synthetic', duration=n.durationMs, ratio=duration?n.validAudioMs/duration:0;
    const coverage=ratio>.99 && ratio<1?'>99':ratio>0 && ratio<.01?'<1':Math.round(ratio*100);
    const epochs=Sounds.epochs(n), label=e=>e.correction||e.label;
    const durationSnore=n.events.filter(e=>label(e)==='snore').reduce((s,e)=>s+(e.activeMs??e.endMs-e.startMs),0);
    const pct=t=>100*t/(duration||1);
    const warnings=[n.issue,n.open?'Sesiune întreruptă. Raport recuperat până la ultima salvare.':'',
      n.unsaved?'Nu am putut salva raportul. Exportă-l înainte de a ieși.':'',
      n.full?'Spațiu insuficient. Unele fragmente lipsesc.':'',
      n.fallback?'Model indisponibil. Activitatea bazată pe volum este neclasificată.':''].filter(Boolean);
    shell(`${demo?'<strong class="demo-label">DEMO · date simulate</strong>':''}
      <header class="head"><div><h1>Sunetele nopții</h1><p>${date(n)} · ${time(n)} – ${time(n,duration)}</p></div>
      <button class="btn" data-json>Exportă JSON</button></header>
      ${warnings.map(t=>`<p class="pill warn">${esc(t)}</p>`).join('')}
      <div class="card">
        <div class="audio-stats">${[[hms(duration/1000),'Monitorizat'],[esc(coverage)+'%','Semnal valid'],[seconds(durationSnore),'Sforăit posibil']].map(([v,k])=>`<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
        <div class="ch"><h3>Activitate sonoră</h3><span class="sm">Intervale de 30 s</span></div>
        <div class="audio-track" role="img" aria-label="Cronologia sunetelor">
          ${n.gaps.map(g=>`<i class="missing" style="left:${pct(g.startMs)}%;width:${pct(g.endMs-g.startMs)}%"></i>`).join('')}
          <div data-marks></div>
        </div>
        ${demo?sensorLanes():''}
        <div class="ch sm"><span>${time(n)}</span><span>${time(n,duration)}</span></div>
        ${demo?'<div class="sound-signals" data-signals aria-live="polite"></div>':''}
        <details><summary>Acoperire și întreruperi · ${n.gaps.length}</summary>
        <div class="epochs sm">${n.gaps.map(g=>`<p>${time(n,g.startMs)} – ${time(n,g.endMs)} · Fără semnal (${seconds(g.endMs-g.startMs)})</p>`).join('')}
        ${epochs.map(e=>`<p>${time(n,e.start)} · ${e.state} · ${seconds(e.valid)} valide</p>`).join('')}</div></details>
      </div>
      <div class="sound-filters">${Object.entries({all:'Toate',...labels}).map(([key,title])=>`<button class="btn" data-filter="${key}">${title} · ${n.events.filter(e=>key==='all'||label(e)===key).length}</button>`).join('')}</div>
      <div class="stack" data-events></div>
      <p class="sm">SomnLens descrie sunetele din cameră. Nu stabilește un diagnostic.</p>
      <details class="card"><summary>Vezi ce adaugă senzorii</summary><p>Telefonul oferă gratuit cronologia sunetelor și fragmentele alese. Kitul adaugă poziția, pulsul și SpO₂ pe aceeași axă temporală. Suprapunerea nu explică de ce a apărut un sunet.</p></details>
      ${demo?'':'<button class="btn danger" data-erase>Șterge noaptea</button>'}`,false);
    const events=$('[data-events]',root);
    function select(e) {
      $$('[data-mark]',root).forEach(m=>m.classList.toggle('picked',m.dataset.mark===e.id));
      $$('[data-event]',root).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.event===e.id)));
      if(!demo) return;
      const cursor=$('[data-cursor]',root);
      cursor.hidden=false;
      cursor.style.left=pct(e.startMs)+'%';
      const [pos,hr,o]=demoSignal(e.startMs);
      $('[data-signals]',root).innerHTML=`<b>${time(n,e.startMs)} · ${labels[label(e)]}</b>
      <span>Poziție · ${pos}</span><span>Puls · ${hr} bpm</span><span>SpO₂ · ${o}%</span>`;
    }
    function list(filter) {
      resetPlayer();
      $$('[data-filter]',root).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));
      const rows=n.events.filter(e=>filter==='all'||filter===label(e));
      $('[data-marks]',root).innerHTML=rows.map(e=>`<i data-mark="${e.id}" class="${label(e)}" style="left:${pct(e.startMs)}%;width:${pct(e.endMs-e.startMs)}%"></i>`).join('');
      if(!rows.length) {
        events.innerHTML=`<p class="card">${!n.validAudioMs?'Nu am putut analiza sunetul':n.events.length?'Niciun sunet din această categorie.':'Nu am detectat evenimente'}</p>`;
        if(demo) {
          $('[data-cursor]',root).hidden=true;
          $('[data-signals]',root).textContent='Alege o categorie cu sunete.';
        }
        return;
      }
      events.innerHTML=rows.map(e=>`<article class="card audio-event">
        <button class="sound-row" data-event="${e.id}"><span class="sound-icon ${label(e)}">${I(e.clip?'play':'wave',20)}</span>
        <span><b>${labels[label(e)]}</b><small>${time(n,e.startMs)} · ${seconds(e.endMs-e.startMs)}${e.notMe?' · Nu sunt eu':''}</small></span>
        <span>${demo?'Vezi':e.clip?'Ascultă':'Detalii'}</span></button>
        <div class="stack" hidden data-detail></div></article>`).join('');
      $$('[data-event]',events).forEach((b,i)=>b.onclick=async()=>{
        const e=rows[i], detail=b.nextElementSibling;
        resetPlayer(); select(e);
        if(demo) { $('.audio-track',root).scrollIntoView({block:'center'}); return; }
        $$('[data-detail]',events).forEach(d=>{ d.hidden=true; d.replaceChildren(); });
        detail.hidden=false;
        detail.innerHTML=`<p class="sm">Inițial · ${labels[e.label]} · ${e.model==='energy-1'?'Activitate neclasificată':'YAMNet'}</p>
          ${e.clip?'<audio controls></audio>':'<p class="sm">Fără fragment audio.</p>'}
          <div class="row"><label>Etichetă <select>${Object.entries(labels).map(([v,t])=>`<option value="${v}" ${label(e)===v?'selected':''}>${t}</option>`).join('')}</select></label>
          <label class="row"><input type="checkbox" ${e.notMe?'checked':''}> Nu sunt eu</label></div>
          <div class="row"><button class="btn" data-edit>Salvează corecția</button>${e.clip?'<button class="btn danger" data-delete>Șterge fragmentul</button>':''}</div>`;
        async function change(remove) {
          if(remove && !await dialog('Ștergi fragmentul?','<p>Rămâne doar evenimentul din jurnal.</p>','Șterge',true)) return;
          resetPlayer();
          const before={...e};
          if(!remove) { e.correction=$('select',detail).value; e.notMe=$('input',detail).checked; }
          try {
            if(host) {
              if(!host.edit(n.sessionId,e.id,e.correction||'',!!e.notMe,remove)) throw Error();
              if(remove) e.clip=false;
            } else if(remove) await AudioStore.remove(n,e);
            else await AudioStore.put(n);
            report(n);
          } catch {
            for(const k of Object.keys(e)) delete e[k];
            Object.assign(e,before);
            toast('Modificarea nu a fost salvată.');
          }
        }
        $('[data-edit]',detail).onclick=()=>change(false);
        if(!e.clip) return;
        $('[data-delete]',detail).onclick=()=>change(true);
        const audio=$('audio',detail);
        try {
          const clip=host?new Blob([Uint8Array.from(atob(host.clip(n.sessionId,e.id)),c=>c.charCodeAt(0))],{type:'audio/wav'}):await AudioStore.get(n,e);
          if(!audio.isConnected) return;
          mediaURL=URL.createObjectURL(clip); player=audio; audio.src=mediaURL;
          await audio.play();
        } catch { if(audio.isConnected) toast('Nu am putut porni redarea.'); }
      });
      if(demo) select(rows[0]);
    }
    $$('[data-filter]',root).forEach(b=>b.onclick=()=>list(b.dataset.filter));
    list('all');
    $('[data-json]',root).onclick=()=>{
      const json=JSON.stringify(Sounds.exportData(n),null,2);
      if(host) host.exportJson(json); else dl('somnlens-audio-'+n.sessionId+'.json',json,'application/json');
    };
    if(!demo) $('[data-erase]',root).onclick=async()=>{
      if(!await dialog('Ștergi noaptea?','<p>Toate fragmentele și evenimentele acestei sesiuni vor fi șterse.</p>','Șterge',true)) return;
      resetPlayer();
      try {
        if(host) { if(!host.erase(n.sessionId)) throw Error(); }
        else await AudioStore.remove(n);
        home('Noaptea a fost ștearsă.');
      } catch { toast('Nu am putut șterge noaptea.'); }
    };
  }
  function render(el) {
    root=el; preferences();
    if(pending) {
      shell('<p role="status">Se închide microfonul…</p>');
      stop?.();
      return;
    }
    if(host && status().running) start(status().test,true);
    else home();
  }
  async function wipe() {
    if(DEMO) return;
    if(host) { if(!host.erase('all')) throw Error(); }
    else await AudioStore.wipe();
    days=7; limit=100;
    try { localStorage.removeItem('audio-retention'); } catch { /* No preferences. */ }
  }
  return {render,leave,wipe};
})();
Pages.sunete={t:'Sunetele nopții',i:'mic',g:'Nopți',bare:1,night:1,r:NightAudio.render};
