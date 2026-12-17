/* Assistant, report, journal, risk, device, recording and first-run pages */
const SB = ['Sforăi tare, cât să se audă printr-o ușă închisă?', 'Te simți des obosit sau somnoros ziua?', 'Te-a văzut cineva oprindu-te din respirat în somn?', 'Ai tensiune mare sau tratament pentru ea?', 'Indicele de masă corporală este peste 35?', 'Ai peste 50 de ani?', 'Gâtul are peste 40 cm?', 'Sexul la naștere este masculin?'];
function riskForm(el, firstRun) {
  const V = S.risk ? [...S.risk] : Array(8).fill(0);
  el.innerHTML = `<div class="g2 w"><div class="card">${SB.map((q, i) => `<label class="sw"><span>${q}</span><input type="checkbox" role="switch" data-q="${i}" ${V[i] ? 'checked' : ''}><i></i></label>`).join('')}</div><div class="card sticky" data-r aria-live="polite"></div></div>`;
  const keep = () => { S.risk = [...V]; if (!DEMO) DB.set('risk', S.risk); };
  const up = () => {
    const n = V.reduce((a, b) => a + b, 0), l = n < 3 ? ['scăzut', 'Repetă chestionarul dacă apar simptome noi.'] : n < 5 ? ['intermediar', 'Câteva nopți înregistrate ajută la discuția cu medicul.'] : ['ridicat', 'Merită o programare la medic, indiferent de nopțile înregistrate.'];
    $('[data-r]', el).innerHTML = `<span>Scor</span><b class="big">${n}<small> din 8</small></b><div class="dots">${V.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><h3>Risc ${l[0]}</h3><p>${l[1]}</p><p class="sm">Un scor mic nu exclude apneea.</p>${S.risk || firstRun ? '' : '<button type="button" class="btn" data-ok>Salvează răspunsurile</button>'}`;
    const b = $('[data-ok]', el); if (b) b.onclick = () => { keep(); up(); toast('Profil salvat.'); };
  };
  $$('[data-q]', el).forEach(x => x.onchange = () => { V[x.dataset.q] = +x.checked; if (!firstRun) keep(); up(); }); up(); return { keep };
}
// Last four seconds of the infrared signal, drawn from the samples that arrived.
function wave(c) {
  const g = c.getContext('2d'); let last = 0;
  const dr = t => {
    if (!c.isConnected) return;
    if (t - last > (Art.still ? 500 : 40)) {
      last = t; const W = c.clientWidth, H = c.clientHeight, k = devicePixelRatio || 1; if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const w = Dev.state === 'live' ? Dev.proc.win : [];
      if (w.length > 5) { const t1 = w[w.length - 1][0], s = w.filter(x => x[0] > t1 - 4), v = s.map(x => -x[2]), a = Math.min(...v), b = Math.max(...v) - a || 1; g.beginPath(); s.forEach((x, i) => g.lineTo(W - (t1 - x[0]) / 4 * W, 10 + (1 - (v[i] - a) / b) * (H - 20))); g.strokeStyle = getComputedStyle(c).getPropertyValue('--s2'); g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); }
    }
    requestAnimationFrame(dr);
  }; requestAnimationFrame(dr);
}
const CT = { ok: 'Contact bun', weak: 'Semnal slab, așază din nou degetul', motion: 'Mișcare, așteaptă câteva secunde', none: 'Niciun deget pe senzor' };
const hms = s => [s / 3600, s / 60 % 60, s % 60].map(x => String(x | 0).padStart(2, '0')).join(':');
const liveO2 = L => Math.min(100, L.spo2 + (Dev.kind === 'sensor' ? S.offset : 0));
const connectBtns = () => `<div class="row">${Dev.can ? `<button type="button" class="btn pri" data-con>${I('chip', 16)} Conectează senzorul</button>` : ''}<button type="button" class="btn" data-sim>Pornește simularea</button></div>${Dev.can ? '' : '<p class="sm">Senzorul se conectează prin USB doar din Chrome sau Edge, pe calculator. Aici poți importa o noapte sau porni simularea.</p>'}`;
const bindCon = el => { const a = $('[data-con]', el), b = $('[data-sim]', el); if (a) a.onclick = () => Dev.connect(); if (b) b.onclick = () => Dev.simulate(); };
const onPage = (k, fn) => { const off = Dev.on(() => document.body.dataset.page === k ? fn() : off()); };

Object.assign(Pages, {
  asistent: { t: 'Asistent', i: 'spark', g: 'Interpretare', r: async el => {
    el.innerHTML = '<header class="head hi"><div class="ava" aria-hidden="true"><canvas></canvas></div><div><h1>Întreabă despre nopțile tale</h1><p>Calculele vin din algoritm, asistentul doar le explică' + simNote() + '</p></div></header><div class="card ais" hidden></div><div class="chat"></div>';
    Art.orb($('.ava canvas', el), 0, { px: 160 }); const A1 = assistant($('.chat', el), { first: DEMO && !phone.matches ? null : 0, scroll: 1 }), box = $('.ais', el); S.ask = A1.say;
    if (!await AI.check() || !box.isConnected) return;
    box.hidden = false; box.innerHTML = `<label class="sw"><span><b>Folosește modelul AI</b><br><span class="sm">Trimite către Anthropic, prin serverul local, întrebarea și rezultatele calculate: rate, ore, poziții, scorul de risc. Semnalul brut, numele nopților și notele rămân aici.</span></span><input type="checkbox" role="switch" ${S.ai ? 'checked' : ''}><i></i></label>`;
    const i = $('input', box); i.onchange = () => { S.ai = i.checked; if (!DEMO) DB.set('ai', S.ai); A1.refresh(); };
  } },

  rapoarte: { t: 'Rapoarte', i: 'file', g: 'Interpretare', r: el => {
    if (!S.cur) { el.innerHTML = head('Raport pentru medic', 'O pagină, cu metoda și limitele ei') + none('Raportul are nevoie de o noapte', 'Cu două sau mai multe nopți include și comparația.'); return; }
    const N = S.nights, R = S.rep || (S.rep = {}), ix = (id, d) => { const i = N.findIndex(n => n.id === id); return i < 0 ? d : i; };
    let i = ix(R.from, Math.max(0, N.length - 14)), j = ix(R.to, N.length - 1), jr = !!R.jr;
    el.innerHTML = head('Raport pentru medic', 'O pagină, cu metoda și limitele ei', `<button type="button" class="btn pri" data-print>${I('print', 16)} Tipărește sau salvează PDF</button>`) + `<div class="rep"><div class="paper"></div><aside class="stack"><details class="card" ${innerWidth >= 1100 ? 'open' : ''}><summary><h3>Ce intră în raport</h3>${I('plus', 18)}</summary><div class="stack"><label class="fld">De la<select data-i></select></label><label class="fld">Până la<select data-j></select></label><label class="sw"><span>Include jurnalul</span><input type="checkbox" role="switch" data-jr ${jr ? 'checked' : ''}><i></i></label><label class="fld">Ce vrei să spui medicului<textarea rows="5" maxlength="600" placeholder="Simptome, de când, ce te îngrijorează">${esc(S.notes)}</textarea></label><p class="sm">Nota nu se salvează și nu pleacă din browser.</p></div></details></aside></div>`;
    const note = () => { const v = S.notes.trim(); $('[data-no]', el).innerHTML = v ? `<h3>Nota persoanei</h3><p class="nw">${esc(v)}</p>` : ''; };
    const draw = () => {
      if (i > j) [i, j] = [j, i]; Object.assign(R, { from: N[i].id, to: N[j].id, jr }); $('[data-i]', el).innerHTML = nopt(N[i]); $('[data-j]', el).innerHTML = nopt(N[j]);
      const L = N.slice(i, j + 1), sc = L.filter(n => n.scored), ok = L.filter(n => !C1.why(n)), a = ok[0] || sc[0] || L[0], b = ok.length > 1 ? ok[ok.length - 1] : null, c = b && C1.compare(a, b), T = C1.trend(L, ok[0]?.share), J = L.filter(n => S.j[n.key]);
      const row = (l, g, d, hl) => `<tr class="${hl ? 'hl' : ''}"><td>${l}</td><td>${g(a)}</td>${b ? `<td>${g(b)}</td><td>${d || '–'}</td>` : ''}</tr>`, pc = (x, y) => x > 0 ? sgn(Math.round((y / x - 1) * 100)) : '–';
      const table = `<table><thead><tr><th></th><th>${a.short}</th>${b ? `<th>${b.short}</th><th>Schimbare</th>` : ''}</tr></thead><tbody>${row('Scăderi pe oră, observat', n => f(n.odi), b && pc(a.odi, b.odi))}${row('Pe spate', n => f(n.rate.spate), b && pc(a.rate.spate, b.rate.spate))}${row('Pe o parte', n => f(n.rate.lateral), b && pc(a.rate.lateral, b.rate.lateral))}${c?.ok ? row(`Ajustat la ${p0(c.share)}% pe spate`, n => f(n === a ? c.a : c.b), sgn(c.pct), 1) : ''}${row('Timp pe spate', n => n.share == null ? '–' : p0(n.share) + '%')}${row('SpO₂ minim, estimat', n => n.min == null ? '–' : Math.round(n.min) + '%')}${row('Timp sub 90%, estimat', n => f(n.low) + ' min')}${row('Ore cu semnal bun', n => `${f(n.usable)} din ${f(n.H)}`)}</tbody></table>`, PS = C1.positions(L), all = PS.ready && PS.used.length > 1 ? `<h3>Pe poziții, toate nopțile cu semnal bun</h3><p>Pe spate: ${f(PS.back.rate)} scăderi pe oră, în ${f(PS.back.h)} ore. Pe o parte: ${f(PS.side.rate)} pe oră, în ${f(PS.side.h)} ore.</p>` : '';
      const dir = T.used < 5 ? `Nopți comparabile: ${T.used}, prea puține pentru o direcție.` : T.dir > 0 ? `Rata ajustată la poziție crește în cele ${T.used} nopți comparabile.` : T.dir < 0 ? `Rata ajustată la poziție scade în cele ${T.used} nopți comparabile.` : `Fără o direcție clară în ${T.used} nopți comparabile.`;
      $('.paper', el).innerHTML = `<div class="ph"><b>SomnLens</b><span>Generat la ${new Date().toLocaleDateString('ro', { day: 'numeric', month: 'long', year: 'numeric' })}</span></div><h2>Rezumat de monitorizare nocturnă</h2><p class="pm">${L.length === 1 ? 'O noapte, ' + L[0].date : `${L.length} nopți, ${L[0].date} – ${L[L.length - 1].date}`}. Cu cel puțin ${C1.RULE.minUsable} ore de semnal bun: ${sc.length} din ${L.length}.${L.some(isSim) ? ' <b>Conține date simulate.</b>' : ''}</p>${sc.length ? table : '<p class="pn">Nicio noapte din interval nu are destul semnal pentru un scor.</p>'}${all}${sc.length > 1 ? `<h3>Evoluție</h3><p>${dir}</p><div data-t></div><p class="pm">Albastru: observat. Roz: ajustat la aceeași poziție.${jr ? ' Triunghi: notă în jurnal.' : ''}</p>` : ''}${S.risk ? `<h3>STOP-BANG, completat de persoană</h3><p>${S.risk.reduce((x, y) => x + y, 0)} din 8.</p>` : ''}${jr ? `<h3>Jurnal</h3><p>${J.length ? J.map(n => `${n.date}: ${S.j[n.key].tags.map(esc).join(', ') || 'nimic special'}, oboseală ${S.j[n.key].e}/5`).join('. ') + '.' : 'Nicio intrare în acest interval.'}</p>` : ''}<div data-no></div><h3>Metodă și limite</h3><p>O scădere înseamnă cel puțin ${C1.RULE.drop} puncte sub mediana ultimelor 2 minute, timp de cel puțin ${C1.RULE.seconds} secunde. Ratele se împart la orele cu semnal bun. Ajustarea recalculează nopțile cu aceeași împărțire a pozițiilor. Senzorul MAX30102 nu este calibrat clinic. Fluxul de aer nu a fost măsurat, deci indicele apnee-hipopnee nu poate fi stabilit.</p><p class="pn"><b>Acest raport nu este un diagnostic.</b> Poate sprijini decizia de a recomanda o investigație de somn.</p>`;
      const t = $('[data-t]', el); if (t) trendChart(t, T, { h: 180, notes: jr }); note();
    };
    const at = e => N.findIndex(n => n.id === e.target.value);
    $('[data-i]', el).onchange = e => { i = at(e); draw(); }; $('[data-j]', el).onchange = e => { j = at(e); draw(); }; $('[data-jr]', el).onchange = e => { jr = e.target.checked; draw(); };
    $('textarea', el).oninput = e => { S.notes = e.target.value; note(); }; $('[data-print]', el).onclick = () => print(); draw();
  } },

  jurnal: { t: 'Jurnal', i: 'book', g: 'Tu', r: el => {
    let k = S.cur?.key || C1.key(Date.now() - 432e5); const N = [...S.nights].reverse().filter((n, i, L) => L.findIndex(q => q.key === n.key) === i);
    const dn = x => { const [y, m, d] = x.split('-'); return C1.dateL(+new Date(y, m - 1, d, 20)); };
    const draw = () => {
      const v = S.j[k] || { tags: [], e: 3 }, E = Object.entries(S.j).sort((a, b) => a[0] < b[0] ? 1 : -1);
      el.innerHTML = head('Ce a fost diferit?', 'Două atingeri, ca nopțile neobișnuite să aibă context') + `<div class="g2"><form class="card"><label class="fld">Noaptea<select data-k>${N.length ? N.map(n => `<option value="${n.key}" ${n.key === k ? 'selected' : ''}>${n.date}</option>`).join('') : `<option value="${k}">${dn(k)}</option>`}</select></label><fieldset><legend>Seara dinainte</legend><div class="chips">${TAGS.map(t => `<label class="chip"><input type="checkbox" value="${t}" ${v.tags.includes(t) ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset><fieldset><legend>Cât de obosit te-ai trezit? 1 înseamnă odihnit</legend><div class="seg five">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="e" value="${n}" ${n === v.e ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset><button class="btn pri">Salvează</button></form><div class="card"><h3>Intrări</h3>${E.length ? E.slice(0, 8).map(([d, j]) => `<div class="jr"><b>${dn(d).replace(/( \p{L}{3})\p{L}+/u, '$1.')}</b><span>${j.tags.map(esc).join(', ') || 'Nimic special'}</span><em>oboseală ${j.e}/5</em></div>`).join('') : '<p class="sm">Nicio intrare încă.</p>'}<p class="sm">Jurnalul arată ce coincide cu nopțile mai grele, nu ce le cauzează.</p></div></div>`;
      $('[data-k]', el).onchange = e => { k = e.target.value; draw(); };
      $('form', el).onsubmit = async e => { e.preventDefault(); await saveJ(k, { tags: $$('input[type=checkbox]:checked', el).map(x => x.value), e: +$('[name=e]:checked', el).value }); draw(); toast('Salvat în jurnal.'); };
    }; draw();
  } },

  risc: { t: 'Profil de risc', i: 'shield', g: 'Tu', r: el => { el.innerHTML = head('Opt întrebări înainte de prima noapte', 'Chestionarul STOP-BANG, folosit pentru depistarea riscului de apnee') + '<div data-f></div>'; riskForm($('[data-f]', el)); } },

  dispozitiv: { t: 'Dispozitiv', i: 'chip', g: 'Tu', r: el => {
    let st; const key = () => Dev.state + Dev.kind + !!Dev.rec;
    const draw = () => {
      st = key(); const on = Dev.state === 'live', lost = Dev.state === 'lost', set = on && Dev.kind === 'sensor' && !Dev.rec ? '' : 'disabled';
      el.innerHTML = head('Senzorul', on ? 'Semnal în timp real' : 'Conectează placa prin USB', `<span class="pill ${lost ? 'warn' : ''}">${I('wave', 15)} ${on ? Dev.kind === 'sim' ? 'Simulare pornită' : 'Conectat' : lost ? 'Deconectat' : 'Neconectat'}</span>`) + (Dev.err ? `<p class="pill warn">${I('alert', 15)} ${Dev.err}</p>` : '')
        + (on ? `<div class="card"><div class="ch"><h3>Semnal optic, infraroșu</h3><span class="sm" data-s></span></div><canvas class="ppg" height="150"></canvas></div><div class="g4" data-v></div><div class="row"><button type="button" class="btn pri" data-go="inregistrare">Mergi la înregistrare</button><button type="button" class="btn" data-off ${Dev.rec ? 'disabled' : ''}>${Dev.kind === 'sim' ? 'Oprește simularea' : 'Deconectează'}</button></div>` : `<div class="card empty">${I('chip', 28)}<h3>Niciun senzor conectat</h3><p>Cablu USB de date, 115200 baud, rânduri <code>ms,red,ir,ax,ay,az</code>.</p>${connectBtns()}</div>`)
        + `<div class="g2"><div class="card"><h3>Pozițiile corpului</h3><p class="sm">Cu senzorul prins pe piept, întinde-te întâi pe spate și salvează, apoi pe stânga și salvează. Repetă dacă muți senzorul.</p><div class="row"><button type="button" class="btn" data-cal ${set}>Acum stau pe spate</button><span class="sm">${S.cal ? 'Salvată' : 'Folosește poziția standard'}</span></div><div class="row"><button type="button" class="btn" data-side ${S.cal ? set : 'disabled'}>Acum stau pe stânga</button><span class="sm">${S.side ? 'Salvată' : S.cal ? 'Fără ea, stânga și dreapta nu sunt sigure' : 'După poziția pe spate'}</span></div></div><div class="card"><h3>Comparație cu un pulsoximetru</h3><p class="sm">Scrie ce arată un aparat certificat în același moment. Diferența se adaugă la nopțile următoare. Nu este o calibrare clinică.</p><form class="row" data-of><input class="in" type="number" inputmode="numeric" min="85" max="100" step="1" placeholder="97" aria-label="Valoarea pulsoximetrului" ${set}><button class="btn" ${set}>Salvează diferența</button><span class="sm">${S.offset ? `Acum: ${S.offset > 0 ? '+' : '−'}${f(Math.abs(S.offset))} puncte` : 'Necalibrat'}</span></form></div></div>
        <div class="card"><h3>Înainte de culcare</h3><ul class="chk">${['Clema acoperă senzorul și nu intră lumină', 'Senzorul de poziție stă pe piept, nu pe mână', 'Cablul este prins, fără tensiune', 'Laptopul este la priză și nu intră în repaus'].map(t => `<li>${I('check', 16)}${t}</li>`).join('')}</ul></div>`;
      bindCon(el); const c = $('canvas', el), o = $('[data-off]', el); if (c) wave(c); if (o) o.onclick = () => Dev.close();
      $('[data-cal]', el).onclick = () => { const g = Dev.proc.live.g; if (!g) return toast('Aștept date de la senzorul de poziție.'); S.cal = g; S.side = null; DB.set('cal', g); DB.set('side', null); Dev.fresh(); toast('Poziția pe spate a fost salvată. Acum întoarce-te pe stânga.'); draw(); };
      $('[data-side]', el).onclick = () => { const g = Dev.proc.live.g; if (!g) return toast('Aștept date de la senzorul de poziție.'); if (Math.abs(g.reduce((s, v, i) => s + v * S.cal[i], 0)) > .7) return toast('Pari încă pe spate. Întoarce-te pe stânga și încearcă din nou.'); S.side = g; DB.set('side', g); Dev.fresh(); toast('Poziția pe stânga a fost salvată.'); draw(); };
      $('[data-of]', el).onsubmit = e => { e.preventDefault(); const r = +$('input', e.target).value, v = Dev.proc?.live.spo2; if (!(r >= 85 && r <= 100)) return toast('Scrie o valoare între 85 și 100.'); if (!(v > 0)) return toast('Nu am o valoare stabilă de la senzor.'); if (Math.abs(r - v) > 8) return toast('Diferența este prea mare. Verifică poziția degetului.'); S.offset = Math.round((r - v) * 10) / 10; DB.set('offset', S.offset); toast('Diferența a fost salvată.'); draw(); };
      up();
    };
    const up = () => { const L = Dev.proc?.live, v = $('[data-v]', el); if (!L || !v) return; const q = Dev.proc.stats, ok = L.contact === 'ok'; $('[data-s]', el).textContent = `${Math.round(q.fs || 0)} Hz, ${f(q.bad / Math.max(1, q.bad + q.lines) * 100)}% rânduri necitibile`; v.innerHTML = kpi('drop', 'SpO₂', ok ? f(liveO2(L)) : '–', '%', 'estimat') + kpi('heart', 'Puls', ok ? Math.round(L.hr) : '–', ' bpm', 'ultimele 5 secunde') + kpi('layers', 'Poziție', L.pos || '–', '', 'din senzorul de pe piept') + kpi('wave', 'Contact', ok ? 'bun' : 'slab', '', CT[L.contact]); };
    draw(); onPage('dispozitiv', () => key() !== st ? draw() : up());
  } },

  inregistrare: { t: 'Înregistrare', p: 'azi', night: 1, r: el => {
    let st; const key = () => Dev.state + Dev.kind + !!Dev.rec;
    const draw = () => {
      st = key(); const on = Dev.state === 'live', rec = Dev.rec;
      el.innerHTML = `<section class="bedside"><div class="bc">${!on ? `<div class="ava lg" aria-hidden="true"><canvas></canvas></div><h1>Pregătit pentru noapte</h1><p>Prinde clema pe deget și senzorul de poziție pe piept, apoi conectează placa la laptop.</p>${Dev.err ? `<p class="pill warn">${I('alert', 15)} ${Dev.err}</p>` : ''}${connectBtns()}<button type="button" class="btn" data-go="azi">Înapoi</button>` : `<span class="pill" data-ct></span><h1 class="clk" data-c></h1><p data-el></p><canvas class="ppg" height="110" aria-hidden="true"></canvas><div class="lv"><div><b data-o></b><span>SpO₂ estimat</span></div><div><b data-h></b><span>puls</span></div><div><b data-p></b><span>poziție</span></div></div><div class="row">${rec ? '<button type="button" class="btn pri" data-stop>Oprește și salvează</button>' : '<button type="button" class="btn pri" data-start disabled>Aștept un contact bun</button><button type="button" class="btn" data-off>Renunță</button>'}</div><p class="sm">${Dev.kind === 'sim' ? 'Semnal simulat, în timp real. Se păstrează separat, la nopțile demo.' : rec ? 'Se salvează la fiecare 30 de secunde. Ține laptopul la priză, cu capacul deschis.' : 'Înregistrarea poate începe după cinci secunde de contact bun.'}</p>`}</div></section>`;
      bindCon(el); if (!on) Art.orb($('.ava canvas', el), 2, { px: 240 }); else wave($('canvas', el));
      const a = $('[data-start]', el), b = $('[data-stop]', el), o = $('[data-off]', el);
      if (a) a.onclick = () => Dev.start(); if (o) o.onclick = () => Dev.close();
      if (b) b.onclick = async () => { if (!await dialog('Oprești înregistrarea?', '<p>Noaptea se salvează și se analizează.</p>', 'Oprește și salvează')) return; const n = await Dev.stop(); await Dev.close(); if (!n) { toast('Sub un minut de semnal, nu am salvat nimic.'); return nav('azi'); } toast(`Noaptea de ${n.date} a fost salvată.`); nav('noaptea'); };
      up();
    };
    const up = () => {
      const c = $('[data-c]', el); if (!c) return; const L = Dev.proc.live, ok = L.contact === 'ok', d = new Date(), s = (q, v) => { $(q, el).textContent = v; };
      s('[data-c]', String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')); s('[data-ct]', CT[L.contact]); $('[data-ct]', el).classList.toggle('warn', !ok);
      s('[data-el]', Dev.rec ? `Înregistrez de ${hms((Date.now() - Dev.rec.start) / 1000)}` : 'Verific semnalul'); s('[data-o]', ok ? f(liveO2(L)) + '%' : '–'); s('[data-h]', ok ? Math.round(L.hr) : '–'); s('[data-p]', L.pos || '–');
      const a = $('[data-start]', el); if (a && Dev.okFor >= 5 && a.disabled) { a.disabled = false; a.textContent = 'Începe noaptea'; }
    };
    draw(); onPage('inregistrare', () => key() !== st ? draw() : up());
  } },

  start: { t: 'Început', bare: 1, r: el => {
    let i = 0, rf; const done = async (go, set) => { S.seen = true; if (!DEMO) await DB.set('seen', true); await S.use(set); nav(go); };
    const li = (ic, a, no) => `<ul class="chk">${a.map(t => `<li class="${no ? 'no' : ''}">${I(ic, 16)}${t}</li>`).join('')}</ul>`, big = (at, ic, h, p) => `<button type="button" class="card" ${at}>${I(ic, 24)}<h3>${h}</h3><p>${p}</p></button>`;
    const draw = () => {
      const st = [
        ['Ce face și ce nu face SomnLens', `<div class="g2"><div class="card"><h3>Face</h3>${li('check', ['Numără scăderile oxigenului din timpul nopții', 'Compară nopțile la aceeași poziție a corpului', 'Pregătește un rezumat pentru medic'])}</div><div class="card"><h3>Nu face</h3>${li('x', ['Nu pune un diagnostic', 'Nu măsoară fluxul de aer', 'Nu exclude apneea dacă o noapte arată bine'], 1)}</div></div><p>Dacă adormi la volan sau te trezești sufocându-te, mergi la medic fără să aștepți date de aici.</p>`],
        ['Opt întrebări despre risc', '<p>Chestionarul STOP-BANG arată dacă merită să te verifici. Îl poți completa și mai târziu.</p><div data-f></div>'],
        ['Cum începi?', `<div class="g3 ch3">${(b => Dev.can ? b : [b[2], b[1], b[0]])([big('data-x="inregistrare"', 'chip', 'Conectează senzorul', 'Placa ESP32, prin USB, din Chrome sau Edge pe calculator.'), big('data-x="import"', 'file', 'Importă o noapte', 'Un fișier CSV cu oră, oxigen, puls și poziție.'), big('data-x="demo"', 'moon', 'Explorează nopțile demo', '14 nopți simulate, separate de datele tale.')]).join('')}</div>`]
      ][i];
      el.innerHTML = `<section class="first-run"><div class="sky" aria-hidden="true"><canvas></canvas></div><div class="fr"><div class="dots" role="img" aria-label="Pasul ${i + 1} din 3">${[0, 1, 2].map(k => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><h1 tabindex="-1">${st[0]}</h1>${st[1]}<div class="row">${i < 2 ? `<button type="button" class="btn pri" data-nx>${i ? 'Salvează și continuă' : 'Continuă'}</button>` : ''}${i === 1 ? '<button type="button" class="btn" data-sk>Sari peste</button>' : ''}${i ? '<button type="button" class="btn" data-bk>Înapoi</button>' : ''}</div></div></section>`;
      Peaks.draw($('.sky canvas', el), 'day'); const on = (s, fn) => { const b = $(s, el); if (b) b.onclick = fn; }, mv = d => { i += d; draw(); scrollTo(0, 0); $('h1', el).focus(); };
      if (i === 1) rf = riskForm($('[data-f]', el), true);
      on('[data-nx]', () => { if (i === 1) rf.keep(); mv(1); }); on('[data-bk]', () => mv(-1)); on('[data-sk]', () => mv(1));
      on('[data-x=inregistrare]', () => done('inregistrare', 'mine')); on('[data-x=demo]', () => done('azi', 'demo')); on('[data-x=import]', () => { pickFile(); done('azi', 'mine'); });
    }; draw();
  } }
});
