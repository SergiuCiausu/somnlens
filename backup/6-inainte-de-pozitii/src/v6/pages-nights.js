/* Shared page pieces and the pages about nights */
const kpi = (ic, l, v, u, n) => `<div class="card kpi">${I(ic)}<span>${l}</span><b>${v}<small>${u}</small></b><em>${n}</em></div>`;
const kpis = (n, r) => kpi('drop', 'Cel mai mic SpO₂', n.min == null ? '–' : Math.round(n.min), '%', 'estimat, necalibrat')
  + kpi('clock', 'Timp sub 90%', f(n.low), ' min', r ? `${f(r.low)} min pe ${r.short}` : 'valoare estimată')
  + kpi('heart', 'Puls mediu', n.hrAvg == null ? '–' : Math.round(n.hrAvg), ' bpm', r?.hrAvg ? `${Math.round(r.hrAvg)} bpm pe ${r.short}` : 'peste toată noaptea')
  + kpi('bed', 'Timp pe spate', n.share == null ? '–' : p0(n.share), '%', n.share == null ? 'fără date de poziție' : r ? `${p0(r.share)}% pe ${r.short}` : 'din timpul cu semnal bun');
const isSim = n => n.source === 'demo' || n.source === 'sim';
const span = n => `${clock(n, 0)}–${clock(n, n.n)}`;
const startBtns = `<div class="row"><button type="button" class="btn pri" data-go="inregistrare">${I('play', 15)} Înregistrează o noapte</button><button type="button" class="btn" data-import>Importă un fișier</button><button type="button" class="btn" data-demo>Vezi nopțile demo</button></div>`;
const none = (h, p) => `<div class="card empty">${I('moon', 28)}<h3>${h}</h3><p>${p}</p>${startBtns}</div>`;

// One cached render of the mountains, reused by the hero, the first run, the landing and the transition.
const Peaks = (() => {
  const c = {}, P = { day: { lit: [255, 178, 172], mid: [158, 116, 210], dark: [62, 58, 148], fog: [206, 192, 244] } };
  return {
    get(k) { if (!c[k]) { c[k] = document.createElement('canvas'); Art.mountains(c[k], { w: 1300, h: 640, hor: .6, scale: 54, cam: 17, seed: 7, pal: P[k] }); } return c[k]; },
    draw(cv, k) { const s = this.get(k); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); }
  };
})();

// What Azi says. Cautious unless the gap is large or the whole period points the same way.
function story() {
  const n = S.cur, r = S.ref, c = cmp(), T = tnd(30);
  if (!n.scored) return { h: 'Semnalul din noaptea asta este prea slab', tag: 'Fără scor', big: f(n.usable), u: 'ore utile', p: `Pentru un scor sunt necesare ${C1.RULE.minUsable} ore cu semnal bun. Graficul se vede, dar cifrele nu intră în comparații.`, go: ['dispozitiv', 'Verifică senzorul'] };
  if (!c.ok) return { h: r ? 'Noaptea asta nu se poate compara' : 'Prima noapte devine reperul tău', tag: r ? 'Fără comparație' : 'Reper', big: f(n.odi), u: 'scăderi/h, observat', p: r || C1.why(n) ? c.reason : 'Un singur număr nu spune dacă s-a schimbat ceva. Încă o noapte face comparația posibilă.', go: ['inregistrare', 'Înregistrează încă o noapte'] };
  const same = T.clear && T.dir === c.dir, firm = same || c.sure !== 'scăzută';
  const h = c.dir === 0 ? 'O noapte asemănătoare cu reperul' : !firm ? 'O diferență, dar prea devreme pentru o concluzie' : c.dir > 0 ? (n.odi < r.odi && n.share < r.share ? 'Ai dormit mai mult pe o parte, nu mai bine' : 'Oxigenul scade mai des decât la început') : 'Mai puține scăderi decât la început';
  return { h, tag: `Ce s-a schimbat din ${r.date}`, big: f(c.b), u: 'scăderi/h, ajustat', p: `Media arată ${f(n.odi)} pe oră, față de ${f(r.odi)}. La aceeași poziție, rata este ${c.dir === 0 ? '<b>aproape la fel</b>' : c.pct == null ? 'diferită' : `<b>cu ${Math.abs(c.pct)}% mai ${c.dir > 0 ? 'mare' : 'mică'}</b>`}. ${same ? `Aceeași direcție apare în ${T.used} nopți.` : sureT(c)}`, go: ['pozitii', 'Compară pozițiile'] };
}
// The lowest oxygen in each short step of the night, so a drop is drawn as deep as it was.
function ridge(el, n) {
  chart(el, W => {
    const m = W < 600, H = m ? 268 : 300, w = W - (m ? 54 : 94), k = Math.max(2, Math.min(n.n, Math.round(w / (m ? 1.6 : 3)))), v = [], sec = [];
    for (let i = 0; i < k; i++) { const a = Math.floor(i * n.n / k), b = Math.max(a + 1, Math.floor((i + 1) * n.n / k)); let q = -1; for (let j = a; j < b; j++) if (n.spo2[j] === n.spo2[j] && (q < 0 || n.spo2[j] < n.spo2[q])) q = j; sec.push(q < 0 ? a : q); v.push(q < 0 ? null : n.spo2[q]); }
    const g = v.filter(x => x != null); if (!g.length) return null;
    const mn = Math.min(...g), lo = Math.min(84, Math.floor(mn) - 3), hi = Math.max(98, Math.ceil(Math.max(...g))), e = [...n.events].sort((a, b) => a.min - b.min)[0], bi = e && Math.min(k - 1, Math.floor(e.at / n.n * k));
    const grid = [96, 92, 90, 88].concat(lo < 80 ? [80] : []).filter(q => q > lo && !(m && q === 92));
    const st = n.n > 7200 ? (m && n.n > 18000 ? 7200 : 3600) : n.n > 1500 ? 1200 : 60, d = new Date(n.start), o = (st - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) % st) % st, ticks = []; for (let t = o; t < n.n; t += st) { const x = t / n.n * w; if (x > 8 && x < w - 14) ticks.push([t / n.n, clock(n, t)]); }
    const deep = e && v[bi] != null ? { i: (bi + .5) / k, v: v[bi], text: `${Math.round(e.min)}% la ${clock(n, e.at)}` } : null;
    return ['Ridge', { H, v, lo, hi, grid, deep, ticks, pos: n.pos.map(p => [p.from / n.n, p.to / n.n, p.p]), label: `Oxigenul din noapte și poziția corpului${deep ? `. Cea mai adâncă scădere: ${deep.text}` : ''}`,
      tip: i => `<b>${clock(n, sec[i])}</b><br>${v[i] == null ? 'Contact slab' : `SpO₂ ${f(v[i])}%`}<br>${C1.posAt(n, sec[i])}` }];
  });
}
function steps(n) {
  const r = [], T = tnd(30);
  if (T.used < 21) r.push(['moon', T.used < 2 ? 'Înregistrează încă o noapte' : 'Continuă să înregistrezi', T.used < 5 ? 'De la cinci nopți se poate vedea o direcție' : 'Trei săptămâni de date fac semnalul mai sigur', 'inregistrare']);
  if (n.scored) r.push(['file', 'Pregătește raportul pentru medic', T.clear && T.dir > 0 ? 'Rata ajustată crește, merită discutat' : 'O pagină, cu metoda și limitele ei', 'rapoarte']);
  if (!S.risk) r.push(['shield', 'Completează profilul de risc', 'Opt întrebări scurte', 'risc']);
  r.push(S.j[n.key] ? ['book', 'Vezi jurnalul', S.j[n.key].tags.join(', ') || 'Nimic special în această seară', 'jurnal'] : ['book', 'Notează cum a fost seara', 'Poate explica o noapte neobișnuită', 'jurnal']);
  return r.slice(0, 3);
}
const seg = (k, opts, v) => `<div class="seg" role="group">${opts.map(([a, l]) => `<button type="button" data-${k}="${a}" aria-pressed="${String(a) === String(v)}">${l}</button>`).join('')}</div>`;
const nightTabs = k => `<div class="seg" role="group" aria-label="Vedere">${[['noaptea', 'Semnale'], ['nopti', 'Nopțile mele']].map(([a, l]) => `<button type="button" data-go="${a}" aria-pressed="${a === k}">${l}</button>`).join('')}</div>`;
const dl = (name, text, type = 'text/csv') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const loc = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

async function importFile(file) {
  const fail = m => dialog('Fișierul nu a putut fi adăugat', `<p>${esc(m)}</p><p class="sm">Merg două formate: o valoare pe secundă, cu coloane pentru oră, SpO₂, puls și poziție, sau semnalul brut al plăcii, <code>ms,red,ir,x,y,z</code>. Merge și o noapte în formatul JSON SomnLens.</p>`, 'Am înțeles');
  if (file.size > 12e7) return fail('Fișierul are peste 120 MB. Împarte-l pe nopți.');
  toast('Citesc fișierul…'); await wait(60); let o, n;
  try { const tx = await file.text(); o = /^\s*\{/.test(tx) ? C1.importJSON(tx) : C1.importCSV(tx, file.lastModified - 8 * 36e5); n = C1.analyse({ id: 'x', ...o.rec }); } catch (e) { return fail(e.message || 'Conținutul nu este un tabel.'); }
  const r = await dialog('Verifică noaptea importată', `<div class="mini"><div><b>${f(n.H)}</b><span>ore în total</span></div><div><b>${f(n.usable)}</b><span>ore utile</span></div><div><b>${n.events.length}</b><span>scăderi</span></div><div><b>${n.share == null ? '–' : p0(n.share) + '%'}</b><span>pe spate</span></div></div><p class="sm">Format: ${o.kind}.${o.skipped ? ` ${o.skipped} rânduri necitibile au fost sărite.` : ''}${n.scored ? '' : ` Sub ${C1.RULE.minUsable} ore utile, deci noaptea apare fără scor.`}${n.share == null ? ' Fără poziție, noaptea nu poate fi comparată.' : ''}</p><label class="fld">Începutul nopții<input type="datetime-local" name="start" value="${loc(n.start)}" required></label>`, 'Adaugă noaptea');
  if (!r) return;
  const start = r.start === loc(n.start) ? n.start : +new Date(r.start) || n.start;
  if (S.mine.some(m => start < m.start + m.n * 1000 && m.start < start + n.n * 1000)) return fail('Ai deja o noapte salvată în acest interval. Șterge-o sau schimbă ora de început.');
  try { const m = await S.add({ ...o.rec, start }); toast(`Noaptea de ${m.date} a fost adăugată.`); nav('noaptea', true); } catch { fail('Browserul nu a putut salva noaptea. Verifică spațiul liber.'); }
}
const pickFile = () => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.csv,.txt,.tsv,.json,text/csv,text/plain,application/json' }); i.onchange = () => i.files[0] && importFile(i.files[0]); i.click(); };

// One-minute samples from data/waves: what the sensor can send, and what snoring would look like.
const samples = `<section class="card smp" data-smp><div class="ch"><h3>Exemple de semnal</h3><select aria-label="Alege un exemplu">${[['sensor', 'Senzor'], ['audio', 'Sunet']].map(([k, l]) => `<optgroup label="${l}">__${k}__</optgroup>`).join('')}</select></div><p data-about></p><div data-w></div><p class="sm" data-src></p></section>`;
function sample(el) {
  const box = $('[data-smp]', el), s = $('select', box); s.innerHTML = s.innerHTML.replace(/__(\w+)__/g, (_, k) => Data.waves.filter(w => w.kind === k).map(w => `<option value="${w.id}">${w.title}</option>`).join(''));
  const draw = () => {
    const w = Data.waves.find(w => w.id === s.value), old = $('[data-w]', box), to = old.cloneNode(false); old.replaceWith(to); $('[data-about]', box).textContent = w.about;
    $('[data-src]', box).textContent = w.kind === 'audio' ? 'Un minut. Sunet simulat. Prototipul nu are microfon.' : 'Un minut de semnal brut, simulat. Nu este o înregistrare reală.';
    const cut = (a, k) => Array.from({ length: k }, (_, i) => { let lo = Infinity, hi = -Infinity; for (let j = Math.floor(i / k * a.length); j < Math.max(Math.floor(i / k * a.length) + 1, (i + 1) / k * a.length); j++) { lo = Math.min(lo, a[j]); hi = Math.max(hi, a[j]); } return [lo, hi]; });
    chart(to, W => { const c = w.channels, k = c?.ir.length; return w.kind === 'audio' ? ['Sound', { h: 120, amp: cut(w.samples, Math.floor(W / 3)).map(([a, b]) => Math.max(b, -a)), label: `${w.title}. ${w.about}` }]
      : ['Raw', { lanes: [{ name: 'Infraroșu', lines: [{ c: 'var(--s2)', v: cut(c.ir, k) }] }, { name: 'Roșu', lines: [{ c: 'var(--coral)', v: cut(c.red, k) }] }, { name: 'Mișcare', lines: [['x', 'var(--s1)'], ['y', 'var(--s3)'], ['z', 'var(--k2)']].map(([a, q]) => ({ c: q, v: cut(c[a], k) })) }], label: `${w.title}. ${w.about}` }]; });
  }; s.onchange = draw; draw();
}

const Pages = {
  azi: { t: 'Azi', i: 'sun', g: 'Nopți', r: el => {
    const n = S.cur, sky = '<div class="sky cover" data-slot="relief-mountains"><canvas></canvas></div>';
    const art = () => { Art.slot($('.sky', el)); Peaks.draw($('.sky canvas', el), 'day'); };
    if (!n) { el.innerHTML = `<section class="relief first">${sky}<div class="ttl"><h1>Dimineața ta începe după prima noapte</h1><p class="sub">Aici vei vedea noaptea trecută și ce s-a schimbat față de nopțile tale.</p>${startBtns}<p class="sub">Nopțile rămân doar în acest browser.</p></div></section>`; art(); return; }
    const s = story(), c = cmp(), r = S.ref;
    el.innerHTML = `<section class="relief">${sky}<i class="cloud" style="left:38%;top:74px"></i><i class="cloud" style="left:53%;top:128px;scale:.6"></i><div class="ttl"><h1>${s.h}</h1><p class="sub">Noaptea de ${n.date}, ${span(n)}${isSim(n) ? ' · date simulate' : ''}</p></div>
    <div class="glass"><span class="tag">${I('spark', 16)} ${s.tag}</span><b class="big">${s.big}<small>${s.u}</small></b><p>${s.p}</p><button type="button" class="btn pri" data-go="${s.go[0]}">${s.go[1]} ${I('right', 15)}</button></div><div class="ridge"></div></section>
    <div class="g4">${kpis(n, r)}</div>
    ${sleepRow(n)}
    <div class="g2"><div class="card"><div class="ch"><h3>Scăderi pe oră, în fiecare poziție</h3>${c.ok ? leg(r.date, n.date) : ''}</div>${c.ok ? bars([['Spate', r.rate.spate, 's1'], ['', n.rate.spate, 's2'], ['Lateral', r.rate.lateral, 's1'], ['', n.rate.lateral, 's2']]) + `<p class="sm">Ai stat pe spate ${p0(n.share)}% din timp, față de ${p0(r.share)}%. Asta schimbă media, dar nu rata din fiecare poziție.</p>` : n.share == null ? '<p class="sm">Această noapte nu are date despre poziție.</p>' : bars([['Spate', n.rate.spate, 's2'], ['Lateral', n.rate.lateral, 's2']]) + `<p class="sm">${n.scored ? 'Scăderi pe oră petrecută în acea poziție.' : 'Valori orientative, din prea puțin semnal.'}</p>`}</div>
    <div class="card"><h3>Ce faci mai departe</h3>${steps(n).map(x => `<a class="step" href="#${x[3]}">${I(x[0])}<span><b>${x[1]}</b>${esc(x[2])}</span>${I('chev', 16)}</a>`).join('')}</div></div>
    <div class="g2"><div class="card"><div class="ch"><h3>${S.nights.length === 1 ? 'O noapte' : `Ultimele ${Math.min(14, S.nights.length)} nopți`}</h3><button type="button" class="btn" data-go="tendinte">Vezi tendințele</button></div><div data-t></div></div><div class="card"><h3>Întreabă</h3><div class="chatbox"></div></div></div>`;
    art(); ridge($('.ridge', el), n); drawSleepRow(el, n);
    if (S.nights.length > 1) trendChart($('[data-t]', el), tnd(14), { h: 250 }); else $('[data-t]', el).innerHTML = '<p class="sm">Graficul apare de la a doua noapte.</p>';
    assistant($('.chatbox', el), { chips: 3 });
  } },

  sumar: SumarPage,

  noaptea: { t: 'Noaptea', i: 'moon', g: 'Nopți', r: el => {
    const n = S.cur; if (!n) { el.innerHTML = head('Noaptea', 'Semnalele, pe aceeași oră', nightTabs('noaptea')) + none('Nicio noapte de arătat', 'Înregistrează, importă sau deschide nopțile demo.'); return; }
    const ev = [...n.events].sort((a, b) => a.min - b.min);
    el.innerHTML = head(`Noaptea de ${n.date}`, `${n.events.length} scăderi ale oxigenului în ${f(n.usable)} ore utile, ${span(n)}`, `<div class="row"><select aria-label="Alege noaptea" data-n>${nopt(n)}</select>${nightTabs('noaptea')}</div>`)
      + (n.scored ? '' : `<p class="pill warn">${I('alert', 15)} Sub ${C1.RULE.minUsable} ore utile. Noaptea se vede, dar nu primește scor.</p>`)
      + `<div class="card"><div class="ch"><h3>Toate semnalele, pe aceeași oră</h3><button type="button" class="btn" data-all hidden>Toată noaptea</button></div><div data-l></div><p class="sm">${n.snore ? 'Sunet simulat. Prototipul nu are microfon.' : 'Sforăitul lipsește: prototipul nu are microfon.'}</p></div>
      <div class="g2"><div class="card"><h3>Scăderi, de la cea mai adâncă</h3>${ev.length ? `<div class="evs">${ev.slice(0, 9).map(e => `<button type="button" data-e="${e.i}"><b>${clock(n, e.at)}</b><span>${e.p}</span><span>${Math.round(e.min)}%</span><span>${e.dur} s</span>${I('chev', 15)}</button>`).join('')}</div>` : '<p class="sm">Nu am găsit scăderi de cel puțin 3 puncte care să țină 10 secunde. Asta nu exclude apneea.</p>'}</div><div class="card" data-x ${phone.matches ? 'hidden' : ''}><h3>Alege o scădere</h3><p class="sm">Graficul se apropie de acel moment, iar aici vezi ce semnale se potrivesc.</p></div></div>${samples}`;
    sample(el);
    const L = lanes($('[data-l]', el), n), all = $('[data-all]', el); all.onclick = () => { L.zoom(0, n.n); all.hidden = true; };
    if (S.at != null) { L.zoom(S.at - 180, S.at + 180); all.hidden = false; S.at = null; }        // a value pressed in Sumar
    $('[data-n]', el).onchange = e => { S.pick(e.target.value); nav('noaptea', true); };
    // Snoring after the drop compared with snoring during it, from the real samples.
    const snoreBack = e => { let q = 0, a = 0, k = 0; for (let i = e.start; i < e.at; i++) q += n.snore[i]; for (let i = e.end; i < Math.min(n.n, e.end + 20); i++, k++) a += n.snore[i]; return k && a / k > 1.3 * q / Math.max(1, e.at - e.start); };
    $$('[data-e]', el).forEach(b => b.onclick = () => {
      const e = n.events[b.dataset.e], li = (ok, t) => `<li class="${ok ? '' : 'no'}">${I(ok ? 'check' : 'x', 16)}${t}</li>`, sn = n.snore && snoreBack(e);
      $$('[data-e]', el).forEach(z => z.classList.toggle('on', z === b));
      const tell = `<h3>${clock(n, e.at)}, ${e.p}</h3><ul class="chk">${li(1, `Oxigenul a coborât ${f(e.depth)} puncte, ${e.dur} s`)}${e.rise == null ? li(0, 'Pulsul nu se citește în acel moment') : li(e.rise > 6, `Pulsul a crescut cu ${Math.round(e.rise)} bpm imediat după`)}${n.snore ? li(sn, sn ? 'Sforăitul a revenit mai tare după scădere' : 'Sforăitul nu s-a schimbat clar') : ''}</ul><p class="sm">Semnalele care se potrivesc întăresc observația, dar nu confirmă o apnee. Fluxul de aer nu este măsurat.${n.snore && phone.matches ? ' Sunetul este simulat: prototipul nu are microfon.' : ''}</p>`;
      // On a phone the chart is far above the list, so the same moment opens in a sheet.
      if (phone.matches) { const d = sheet(tell.replace('</h3>', '</h3><div data-l></div>')); lanes($('[data-l]', d), n, { from: Math.max(0, e.at - 120), to: Math.min(n.n, e.at + 120) }); d.classList.toggle('sc', d.scrollHeight > d.clientHeight + 1); }
      else { L.zoom(e.at - 180, e.at + 180); all.hidden = false; $('[data-x]', el).innerHTML = tell; }
    });
  } },

  nopti: { t: 'Nopțile mele', p: 'noaptea', r: el => {
    const N = S.nights, mo = new Map(); N.forEach(n => { const k = n.key.slice(0, 7); mo.set(k, [...(mo.get(k) || []), n]); });
    const cal = [...mo].slice(-2).map(([k, L]) => {
      const [y, m] = k.split('-').map(Number), d0 = (new Date(y, m - 1, 1).getDay() + 6) % 7, nd = new Date(y, m, 0).getDate();
      return `<div class="cal"><h4>${new Date(y, m - 1, 1).toLocaleDateString('ro', { month: 'long', year: 'numeric' })}</h4><div>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(d0)}${[...Array(nd)].map((_, i) => { const n = L.findLast(x => +x.key.slice(8) === i + 1); return n ? `<button type="button" data-o="${n.id}" class="${n.scored ? 'has' : 'weak'}" aria-label="Deschide noaptea de ${n.date}">${i + 1}</button>` : `<i>${i + 1}</i>`; }).join('')}</div></div>`;
    }).join('');
    const rowH = n => `<div class="nr${n === S.cur ? ' on' : ''}"><button type="button" class="nb" data-o="${n.id}"><b>${esc(n.name || n.date)}</b><span>${n.name ? n.date + ', ' : ''}${span(n)}, ${f(n.usable)} ore utile</span>${(p => p ? `<span>${profN(p)}</span>` : '')(C1.profile([n]))}</button><span class="pill">${SRC[n.source]}</span><strong>${n.scored ? f(n.odi) + '<small>/h</small>' : '<em>fără scor</em>'}</strong><details class="mn"><summary aria-label="Acțiuni pentru noaptea de ${n.date}">···</summary><div><button type="button" data-ren="${n.id}">Redenumește</button><button type="button" data-csv="${n.id}">Exportă CSV</button><button type="button" data-del="${n.id}">Șterge</button></div></details></div>`;
    el.innerHTML = head('Nopțile mele', S.set === 'demo' ? 'Set demonstrativ, separat de nopțile tale' : N.length ? `${N.length === 1 ? 'O noapte salvată' : N.length + ' nopți salvate'} în acest browser` : 'Nimic salvat încă', nightTabs('nopti'))
      + `<div class="row">${seg('set', [['mine', 'Ale mele'], ['demo', 'Demo']], S.set)}<button type="button" class="btn" data-import>${I('plus', 15)} Importă un fișier</button><button type="button" class="btn" data-go="inregistrare">${I('play', 15)} Înregistrează</button></div>`
      + historyCards()
      + (N.length ? `<div class="g2 w"><div class="card nl">${[...N].reverse().map(rowH).join('')}</div><div class="card">${cal}<p class="sm">Conturul punctat înseamnă semnal insuficient.</p></div></div>` : none('Începe cu o noapte', 'Nopțile salvate apar aici, cu sursa și calitatea lor.'))
      + `<div class="card"><h3>Datele tale</h3><p class="sm">Nopțile, jurnalul și răspunsurile stau doar în acest browser${DB.safe ? '' : DEMO ? '. În modul de prezentare nu se salvează nimic' : '. Browserul blochează salvarea, deci se pierd la închidere'}.</p><div class="row"><button type="button" class="btn" data-expall>Exportă tot</button><button type="button" class="btn" data-wipe>Șterge tot</button></div></div>`;
    drawHistory(el);
    const by = id => S.nights.find(n => n.id === id), re = () => nav('nopti', true), on = (a, fn) => $$(`[data-${a}]`, el).forEach(b => b.onclick = () => fn(by(b.dataset[a]), b));
    on('o', n => { S.pick(n.id); nav('noaptea'); });
    $$('[data-set]', el).forEach(b => b.onclick = async () => { await S.use(b.dataset.set); re(); });
    on('ren', async n => { const r = await dialog('Redenumește noaptea', `<label class="fld">Nume<input name="name" maxlength="40" value="${esc(n.name || '')}" placeholder="${n.date}"></label>`, 'Salvează'); if (r) { await S.edit(n, { name: r.name.trim() || undefined }); re(); } });
    on('csv', n => dl(`somnlens-${n.key}${isSim(n) ? '-simulat' : ''}.csv`, C1.toCSV(n)));
    on('del', async n => { if (await dialog('Ștergi noaptea?', `<p>Noaptea de ${n.date} dispare din acest browser. Nu poate fi recuperată dacă nu ai exportat-o.</p>`, 'Șterge noaptea', true)) { await S.remove(n.id); re(); toast('Noaptea a fost ștearsă.'); } });
    $('[data-expall]', el).onclick = () => dl(`somnlens-export-${C1.key(Date.now())}.json`, JSON.stringify({ app: 'SomnLens', set: S.set, risk: S.risk, jurnal: S.j, nights: N.map(n => ({ start: new Date(n.start).toISOString(), source: n.source, name: n.name, csv: C1.toCSV(n) })) }), 'application/json');
    $('[data-wipe]', el).onclick = async () => {
      if (Dev.rec) return toast('Oprește întâi înregistrarea.');
      if (!await dialog('Ștergi tot?', `<p>Se șterg ${S.mine.length === 1 ? 'o noapte' : S.mine.length + ' nopți'}, jurnalul, profilul de risc și setările din acest browser. Acțiunea nu poate fi anulată.</p>`, 'Șterge tot', true)) return;
      await DB.wipe(); Object.assign(S, { mine: [], jr: {}, risk: null, cal: null, side: null, offset: 0, ai: false, notes: '', seen: false, rep: null }); await S.use('mine'); toast('Totul a fost șters.'); nav('start');
    };
  } },

  pozitii: { t: 'Poziții', i: 'layers', g: 'Nopți', r: el => {
    if (S.nights.length < 2) { el.innerHTML = head('Tu te-ai schimbat sau doar poziția?', 'Ai nevoie de două nopți') + none('Încă nu ai ce compara', 'Două nopți, fiecare cu cel puțin 30 de minute pe spate și pe o parte.'); return; }
    let b = S.cur, a = S.ref || S.nights.find(n => n !== b);
    const q = n => `<b class="big">${n.scored ? f(n.odi) : '–'}<small>/h</small></b><em>${n.share == null ? 'fără poziție' : p0(n.share) + '% din timp pe spate'}</em>`, g = id => S.nights.find(n => n.id === id);
    const draw = () => {
      el.innerHTML = head('Tu te-ai schimbat sau doar poziția?', 'Compară două nopți ca și cum ai fi dormit la fel') + `<div class="g2 quiz"><div class="card"><select aria-label="Prima noapte" data-a>${nopt(a)}</select>${q(a)}</div><div class="card"><select aria-label="A doua noapte" data-b>${nopt(b)}</select>${q(b)}</div></div><div data-p></div>`;
      $('[data-a]', el).onchange = e => { a = g(e.target.value); draw(); }; $('[data-b]', el).onchange = e => { b = g(e.target.value); draw(); };
      if (a === b) $('[data-p]', el).innerHTML = '<div class="card empty"><h3>Alege două nopți diferite</h3></div>'; else posLab($('[data-p]', el), a, b, S.nights.filter(n => n.start >= Math.min(a.start, b.start) && n.start <= Math.max(a.start, b.start)));
    }; draw();
  } },

  tendinte: { t: 'Tendințe', i: 'trend', g: 'Nopți', r: el => {
    if (S.nights.length < 2) { el.innerHTML = head('Tendințe', 'Direcția, nu o singură noapte') + none('Graficul apare de la a doua noapte', 'De la cinci nopți comparabile îți putem spune și dacă există o direcție.'); return; }
    let k = S.nights.length > 14 ? 30 : S.nights.length > 7 ? 14 : 7;
    const draw = () => {
      const T = tnd(k), P = T.pts, L = P[P.length - 1], miss = P.filter(p => p.obs == null).length, v = P.filter(p => p.adj != null), o = P.filter(p => p.obs != null), v0 = v[0], v1 = v[v.length - 1], sh = p => p.share == null ? '' : p0(p.share) + '%';
      const msg = T.used < 5 ? ['Prea puține nopți pentru o direcție', `${T.used} din cel puțin 5 nopți comparabile.`] : T.dir > 0 ? ['La aceeași poziție, scăderile sunt tot mai dese', `Rata ajustată a urcat de la ${f(v0.adj)} la ${f(v1.adj)} pe oră${o[o.length - 1].obs < o[0].obs && L.share < P[0].share ? ', deși media observată a coborât fiindcă ai stat mai puțin pe spate' : ''}. Merită discutat cu un medic.`] : T.dir < 0 ? ['La aceeași poziție, scăderile sunt mai rare', `Rata ajustată a coborât de la ${f(v0.adj)} la ${f(v1.adj)} pe oră.`] : ['Nicio direcție clară', 'Diferențele dintre nopți pot fi întâmplătoare.'];
      el.innerHTML = head('Tendințe', `${P[0].n.date} – ${L.n.date}, ${P.length} nopți`, seg('k', [[7, '7 nopți'], [14, '14'], [30, '30']], k))
        + `<div class="card"><div class="ch"><h3>Scăderi pe oră</h3><div class="legend"><span><i class="s1"></i>observat</span><span><i class="s2"></i>ajustat la aceeași poziție</span>${P.some(p => S.j[p.n.key]?.tags.length) ? '<span><i class="nt"></i>notă în jurnal</span>' : ''}</div></div><div data-t></div>${miss ? `<p class="sm">${miss === 1 ? 'O noapte are prea puțin semnal și este sărită' : miss + ' nopți au prea puțin semnal și sunt sărite'}: linia punctată doar leagă vecinele.</p>` : ''}</div>
        <div class="g2"><div class="card"><h3>${msg[0]}</h3><p>${msg[1]}</p><button type="button" class="btn" data-go="pozitii">Compară pozițiile ${I('right', 15)}</button></div><div class="card"><h3>Timp petrecut pe spate</h3><div data-cols></div></div></div>
        <details class="card"><summary>Tabel cu toate nopțile ${I('plus', 18)}</summary><div class="scroll"><table><thead><tr><th>Noaptea</th><th>Ore utile</th><th>Observat</th><th>Ajustat</th><th>Spate</th><th>Lateral</th><th>Pe spate</th><th>Jurnal</th></tr></thead><tbody>${P.map(p => `<tr><td>${p.n.date}</td><td>${f(p.n.usable)}</td><td>${f(p.obs)}</td><td>${f(p.adj)}</td><td>${p.obs == null ? '–' : f(p.n.rate.spate)}</td><td>${p.obs == null ? '–' : f(p.n.rate.lateral)}</td><td>${sh(p) || '–'}</td><td>${(S.j[p.n.key]?.tags || []).map(esc).join(', ') || '–'}</td></tr>`).join('')}</tbody></table></div></details>`;
      trendChart($('[data-t]', el), T, { h: 300 }); backChart($('[data-cols]', el), P.map(p => p.n), 190); $$('[data-k]', el).forEach(b => b.onclick = () => { k = +b.dataset.k; draw(); });
    }; draw();
  } }
};
