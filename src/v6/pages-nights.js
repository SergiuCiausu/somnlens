/* Shared page pieces and the pages about nights */
const kpi = (ic, l, v, u, n) => `<div class="card kpi">${I(ic)}<span>${l}</span><b>${v}<small>${u}</small></b><em>${n}</em></div>`;
const isSim = n => n.source === 'demo' || n.source === 'sim';
const span = n => `${clock(n, 0)}–${clock(n, n.n)}`;
const startBtns = `<div class="row"><button type="button" class="btn pri" data-go="somn">${I('play', 15)} Începe o noapte</button><button type="button" class="btn" data-import>Importă un fișier</button><button type="button" class="btn" data-demo>Vezi nopțile demo</button></div>`;
const none = (h, p) => `<div class="card empty">${I('moon', 28)}<h3>${h}</h3><p>${p}</p>${startBtns}</div>`;

// One cached render of the mountains, reused by the hero, the first run, the landing and the transition.
const Peaks = (() => {
  const c = {}, P = { day: { lit: [255, 178, 172], mid: [158, 116, 210], dark: [62, 58, 148], fog: [206, 192, 244] } };
  return {
    get(k) { if (!c[k]) { c[k] = document.createElement('canvas'); Art.mountains(c[k], { w: 1300, h: 640, hor: .6, scale: 54, cam: 17, seed: 7, pal: P[k] }); } return c[k]; },
    draw(cv, k) { const s = this.get(k); cv.width = s.width; cv.height = s.height; cv.getContext('2d').drawImage(s, 0, 0); }
  };
})();

// What Jurnal says: a headline, one line and, where there is room, the reason. Cautious unless the gap is large or the whole period points the same way.
function story() {
  const n = S.cur, r = S.ref, c = cmp(), T = tnd(30);
  if (!n.scored) return { h: 'Semnalul din noaptea asta este prea slab', l: `${f(n.usable)} ore cu semnal bun. Pentru un scor sunt necesare ${C1.RULE.minUsable}.`, p: 'Graficul se vede, dar cifrele nu intră în comparații.', go: ['dispozitiv', 'Verifică senzorul'] };
  if (!c.ok) return r ? { h: 'Noaptea asta nu se poate compara', l: c.reason, p: `Media observată este ${f(n.odi)} scăderi pe oră.`, go: ['pozitii', 'Vezi pozițiile'] }
    : { h: 'Prima noapte devine reperul tău', l: `${f(n.odi)} scăderi pe oră, observat.`, p: C1.why(n) ? c.reason : 'Încă o noapte face comparația posibilă.', go: S.nights.length > 1 ? ['statistici', 'Vezi istoricul'] : ['somn', 'Înregistrează încă o noapte'] };
  const same = T.clear && T.dir === c.dir, firm = same || c.sure !== 'scăzută';
  const h = c.dir === 0 ? 'O noapte asemănătoare cu reperul' : !firm ? 'O diferență, dar prea devreme pentru o concluzie' : c.dir > 0 ? (n.odi < r.odi && n.share < r.share ? 'Mai mult pe o parte, nu mai bine' : 'Oxigenul scade mai des decât la început') : 'Mai puține scăderi decât la început';
  return { h, l: `La aceeași poziție: <b>${f(c.b)} pe oră</b>, față de ${f(c.a)}`, p: `Media arată ${f(n.odi)}, față de ${f(r.odi)} pe ${r.date}. La aceeași poziție, rata este ${c.dir === 0 ? 'aproape la fel' : c.pct == null ? 'diferită' : `cu ${Math.abs(c.pct)}% mai ${c.dir > 0 ? 'mare' : 'mică'}`}. ${same ? `Aceeași direcție apare în ${T.used} nopți.` : sureT(c)}`, go: ['pozitii', 'Vezi pozițiile'] };
}
// Romanian counts: 1 scădere, 5 scăderi, 36 de scăderi.
const drops = k => k === 1 ? 'o scădere' : `${k || 'nicio'} ${k === 0 ? 'scădere' : k % 100 > 0 && k % 100 < 20 ? 'scăderi' : 'de scăderi'}`;
// The lowest oxygen in each short step of the night, so a drop is drawn as deep as it was.
// `open` makes the deepest drop a shortcut to that moment; the landing page draws the same chart without it.
function ridge(el, n, open) {
  chart(el, W => {
    const m = W < 600, H = open ? (m ? 296 : 372) : m ? 268 : 300, w = W - (m ? 54 : 94), k = Math.max(2, Math.min(n.n, Math.round(w / (m ? 1.6 : 3)))), v = [], sec = [];
    for (let i = 0; i < k; i++) { const a = Math.floor(i * n.n / k), b = Math.max(a + 1, Math.floor((i + 1) * n.n / k)); let q = -1; for (let j = a; j < b; j++) if (n.spo2[j] === n.spo2[j] && (q < 0 || n.spo2[j] < n.spo2[q])) q = j; sec.push(q < 0 ? a : q); v.push(q < 0 ? null : n.spo2[q]); }
    const g = v.filter(x => x != null); if (!g.length) { el.innerHTML = '<p class="nosig">Nu există semnal de oxigen în noaptea asta.</p>'; return null; }
    const mn = Math.min(...g), lo = Math.min(84, Math.floor(mn) - 3), hi = Math.max(98, Math.ceil(Math.max(...g))), e = [...n.events].sort((a, b) => a.min - b.min)[0], bi = e && Math.min(k - 1, Math.floor(e.at / n.n * k));
    const grid = [96, 92, 90, 88].concat(lo < 80 ? [80] : []).filter(q => q > lo && !(m && q === 92));
    const st = n.n > 7200 ? (m && n.n > 18000 ? 7200 : 3600) : n.n > 1500 ? 1200 : 60, d = new Date(n.start), o = (st - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) % st) % st, ticks = []; for (let t = o; t < n.n; t += st) { const x = t / n.n * w; if (x > 8 && x < w - 14) ticks.push([t / n.n, clock(n, t)]); }
    const deep = e && v[bi] != null ? { i: (bi + .5) / k, v: v[bi], text: `${Math.round(e.min)}% la ${clock(n, e.at)}`, go: open && (() => open(e.at)) } : null;
    return ['Ridge', { H, v, lo, hi, grid, deep, ticks, pos: n.pos.map(p => [p.from / n.n, p.to / n.n, p.p]), label: `Oxigenul din noapte și poziția corpului${deep ? `. Cea mai adâncă scădere: ${deep.text}` : ''}`,
      tip: i => `<b>${clock(n, sec[i])}</b><br>${v[i] == null ? 'Contact slab' : `SpO₂ ${f(v[i])}%`}<br>${C1.posAt(n, sec[i])}` }];
  });
}
function steps(n) {
  const r = [], T = tnd(30);
  if (T.used < 21) r.push(['moon', T.used < 2 ? 'Înregistrează încă o noapte' : 'Continuă să înregistrezi', T.used < 5 ? 'De la cinci nopți se poate vedea o direcție' : 'Trei săptămâni de date fac semnalul mai sigur', 'somn']);
  if (n.scored) r.push(['file', 'Pregătește raportul pentru medic', T.clear && T.dir > 0 ? 'Rata ajustată crește, merită discutat' : 'O pagină, cu metoda și limitele ei', 'rapoarte']);
  if (!S.risk) r.push(['shield', 'Completează profilul de risc', 'Opt întrebări scurte', 'risc']);
  return r.slice(0, 3);
}
const seg = (k, opts, v) => `<div class="seg" role="group">${opts.map(([a, l]) => `<button type="button" data-${k}="${a}" aria-pressed="${String(a) === String(v)}">${l}</button>`).join('')}</div>`;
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
  try { const m = await S.add({ ...o.rec, start }); toast(`Noaptea de ${m.date} a fost adăugată.`); nav('jurnal', true); } catch { fail('Browserul nu a putut salva noaptea. Verifică spațiul liber.'); }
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
  noaptea: { t: 'Noaptea', p: 'jurnal', r: el => {
    const n = S.cur; if (!n) { el.innerHTML = head('Noaptea', 'Semnalele, pe aceeași oră') + none('Nicio noapte de arătat', 'Înregistrează, importă sau deschide nopțile demo.'); return; }
    const ev = [...n.events].sort((a, b) => a.min - b.min);
    el.innerHTML = head(`Noaptea de ${n.date}`, `${n.events.length} scăderi ale oxigenului în ${f(n.usable)} ore utile, ${span(n)}`, `<div class="row"><select aria-label="Alege noaptea" data-n>${nopt(n)}</select></div>`)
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

  nopti: { t: 'Toate nopțile', p: 'statistici', r: el => {
    const N = S.nights;
    const rowH = n => `<div class="nr${n === S.cur ? ' on' : ''}"><button type="button" class="nb wf" data-o="${n.id}">${Fig(C1.profile([n]), 1)}<b>${esc(n.name || n.date)}</b><span>${n.name ? n.date + ', ' : ''}${span(n)}, ${f(n.usable)} ore utile</span>${(p => p ? `<span>${profN(p)}</span>` : '')(C1.profile([n]))}</button><span class="pill">${SRC[n.source]}</span><strong>${n.scored ? f(n.odi) + '<small>/h</small>' : '<em>fără scor</em>'}</strong><details class="mn"><summary aria-label="Acțiuni pentru noaptea de ${n.date}">···</summary><div><button type="button" data-ren="${n.id}">Redenumește</button><button type="button" data-csv="${n.id}">Exportă CSV</button><button type="button" data-del="${n.id}">Șterge</button></div></details></div>`;
    el.innerHTML = head('Toate nopțile', S.set === 'demo' ? 'Set demonstrativ, separat de nopțile tale' : N.length ? `${N.length === 1 ? 'O noapte salvată' : N.length + ' nopți salvate'} în acest browser` : 'Nimic salvat încă')
      + `<div class="row">${seg('set', [['mine', 'Ale mele'], ['demo', 'Demo']], S.set)}<button type="button" class="btn" data-import>${I('plus', 15)} Importă un fișier</button><button type="button" class="btn" data-go="somn">${I('play', 15)} Începe o noapte</button></div>`
      + (N.length ? `<div class="card nl">${[...N].reverse().map(rowH).join('')}</div>` : none('Începe cu o noapte', 'Nopțile salvate apar aici, cu sursa și calitatea lor.'));
    const by = id => S.nights.find(n => n.id === id), re = () => nav('nopti', true), on = (a, fn) => $$(`[data-${a}]`, el).forEach(b => b.onclick = () => fn(by(b.dataset[a]), b));
    on('o', n => { S.pick(n.id); nav('jurnal'); });
    $$('[data-set]', el).forEach(b => b.onclick = async () => { await S.use(b.dataset.set); re(); });
    on('ren', async n => { const r = await dialog('Redenumește noaptea', `<label class="fld">Nume<input name="name" maxlength="40" value="${esc(n.name || '')}" placeholder="${n.date}"></label>`, 'Salvează'); if (r) { await S.edit(n, { name: r.name.trim() || undefined }); re(); } });
    on('csv', n => dl(`somnlens-${n.key}${isSim(n) ? '-simulat' : ''}.csv`, C1.toCSV(n)));
    on('del', async n => { if (await dialog('Ștergi noaptea?', `<p>Noaptea de ${n.date} dispare din acest browser. Nu poate fi recuperată dacă nu ai exportat-o.</p>`, 'Șterge noaptea', true)) { await S.remove(n.id); re(); toast('Noaptea a fost ștearsă.'); } });
  } },

  pozitii: PosPage,

};
