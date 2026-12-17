// Optional, transient overlay. It cannot change kit events or a saved night.
function attachAudioTrack(container,night,chart,reset) {
  const button=document.createElement('button');
  button.className='btn';
  button.textContent='Adaugă pista audio · JSON';
  const panel=document.createElement('div');
  panel.className='stack'; panel.hidden=true;
  container.append(button,panel);
  button.onclick=()=>{
    const file=Object.assign(document.createElement('input'),{type:'file',accept:'application/json,.json'});
    file.onchange=async()=>{
      if(!file.files[0]) return;
      panel.hidden=true;
      panel.replaceChildren();
      try {
        if(file.files[0].size>12000000) throw Error();
        const n=readAudio(await file.files[0].text());
        if((n.source==='synthetic')!==isSim(night)) return toast('Sunetele simulate și nopțile reale se păstrează separat.');
        const choice=await dialog('Sincronizează sunetele',
          `<p>Introdu diferența dintre începutul audio și cel al senzorilor. Pentru un început comun confirmat, scrie 0.</p>
          <label class="fld">Decalaj în milisecunde<input type="number" step="1" required name="offset" placeholder="2000 pentru 2 s mai târziu"></label>
          <p class="sm">Fără un reper comun, renunță. Pista rămâne doar pe acest ecran.</p>`,'Confirmă decalajul');
        if(!choice) return;
        const rows=audioTrack(n,night,{confirmedOffsetMs:Number(choice.offset)});
        if(!rows?.length) return toast('Nu sunt sunete în intervalul comun.');
        panel.hidden=false;
        panel.innerHTML=`<h4>Sunete · ${rows.length} ${isSim(night)?'· DEMO · date simulate':''}</h4>
          <div class="audio-track">${rows.map(e=>`<i class="${e.label}" style="left:${100*e.second/night.n}%;width:${100*Math.min(night.n-e.second,(e.endMs-e.startMs)/1000)/night.n}%"></i>`).join('')}</div>
          <label class="fld">Moment<select>${rows.map((e,i)=>`<option value="${i}">${clock(night,e.second)}:${String(new Date(night.start+e.second*1000).getSeconds()).padStart(2,'0')} · ${Sounds.labels[e.label]}</option>`).join('')}</select></label>
          <p role="status"></p><p class="sm">Coincidența în timp nu stabilește cauza.</p>`;
        const select=$('select',panel);
        select.onchange=()=>{
          const e=rows[+select.value];
          $('p',panel).textContent=`Secunda ${e.second} · ${e.position||'Poziție lipsă'} · SpO₂ ${e.spo2==null?'–':Math.round(e.spo2)+'%'} · Puls ${e.hr==null?'–':Math.round(e.hr)+' bpm'}`;
          chart.zoom(Math.max(0,e.second-90),Math.min(night.n,e.second+90));
          reset.hidden=false;
        };
        select.onchange();
      } catch { toast('Fișierul audio nu respectă formatul SomnLens v1.'); }
    };
    file.click();
  };
}
