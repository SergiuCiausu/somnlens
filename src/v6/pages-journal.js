/* Jurnal: one night, from the number at the top to the evening before it */
// Every evening that can be opened: recorded nights, and nights timed without a sensor.
const entries = () => [...S.nights.map(n => { const o = C1.overview(n); return { n, key: n.key, date: n.date, short: n.short, from: n.start + o.from * 1000, to: n.start + o.to * 1000, dur: o.sleep }; }), ...(S.set === 'mine' ? S.sl : []).map(s => ({ s, key: C1.key(s.from), date: C1.dateL(s.from), short: C1.dateS(s.from), from: s.from, to: s.to, dur: (s.to - s.from) / 1000 }))].sort((a, b) => a.from - b.from);
const openE = e => { if (e.n) S.pick(e.n.id); else S.slp = e.s; nav('jurnal', true); };
const GOAL = 8 * 3600, ring = s => { const v = Math.min(1, s / GOAL), c = 2 * Math.PI * 52; return `<div class="rg"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" class="v" stroke-dasharray="${(v * c).toFixed(1)} ${c.toFixed(1)}"/></svg><div><b>${p0(s / GOAL)}<small>%</small></b><span>din 8 ore</span></div></div>`; };
// The last two months with nights. Pressing a day opens it.
function calendar(E) {
  const mo = new Map(); E.forEach(e => { const k = e.key.slice(0, 7); mo.set(k, [...(mo.get(k) || []), e]); });
  return [...mo].slice(-2).map(([k, L]) => {
    const [y, m] = k.split('-').map(Number), d0 = (new Date(y, m - 1, 1).getDay() + 6) % 7, nd = new Date(y, m, 0).getDate();
    return `<div class="cal"><h4>${new Date(y, m - 1, 1).toLocaleDateString('ro', { month: 'long', year: 'numeric' })}</h4><div>${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat(d0)}${[...Array(nd)].map((_, i) => { const e = L.findLast(x => +x.key.slice(8) === i + 1); return e ? `<button type="button" data-day="${E.indexOf(e)}" class="${e.n?.scored ? 'has' : 'weak'}" aria-label="Deschide noaptea de ${e.date}">${i + 1}</button>` : `<i>${i + 1}</i>`; }).join('')}</div></div>`;
  }).join('') + '<p class="sm">Conturul punctat înseamnă semnal insuficient sau doar cronometru.</p>';
}
const bindCal = (el, E, then) => $$('[data-day]', el).forEach(b => b.onclick = () => { then?.(); openE(E[b.dataset.day]); });
const askLink = i => `<button type="button" class="card step" data-askq="${i}">${I('spark')}<span><b>${ANS[i].q}</b>Întreabă Lens AI</span>${I('chev', 16)}</button>`;

// The loudest ten seconds of a stretch of snoring.
const loudest = (n, v) => { let at = v.from, mx = -1; for (let a = v.from; a <= Math.max(v.from, v.to - 10); a += 5) { let s = 0; for (let i = Math.floor(a); i < a + 10 && i < n.n; i++) s += n.snore[i]; if (s > mx) { mx = s; at = a; } } return at; };
/* Sound for the demo nights: noise shaped by the snoring loudness in the night's JSON. Nothing is a recording. */
const Snore = { src: null, end: null, stop() { const s = this.src, f = this.end; this.src = this.end = null; try { s?.stop(); } catch { } f?.(); },
  play(n, from, sec, end) {
    this.stop(); Bell.unlock(); const c = Bell.ctx; if (!c) return;
    const R = c.sampleRate, N = Math.floor(R * sec), K = Math.ceil(sec * 20), env = C1.sound(n, from, from + sec, K), b = c.createBuffer(1, N, R), d = b.getChannelData(0); let l1 = 0, l2 = 0, ph = 0;
    for (let i = 0; i < N; i++) { const x = i / N * (K - 1), k = x | 0, e = env[k] + (env[Math.min(K - 1, k + 1)] - env[k]) * (x - k); ph += (62 + 22 * e) / R; const pulse = .25 + .75 * Math.max(0, 1 - 2.6 * (ph % 1)); l1 += .09 * ((Math.random() * 2 - 1) - l1); l2 += .16 * (l1 - l2); d[i] = l2 * pulse * e; }
    let mx = .01; for (let i = 0; i < N; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < N; i++) d[i] *= .7 / mx;
    const s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.onended = () => { if (this.src === s) this.stop(); }; this.src = s; this.end = end; s.start();
  } };

const NightView = {
  oxigen: (n, o, st, c, r) => `<div class="g2"><section class="card"><h3>Oxigen</h3><div class="sts">${st('În medie', o.o2.avg && { v: o.o2.avg }, '%', 1, 'estimat, necalibrat')}${st('Cel mai mare', o.o2.max, '%', 1)}${st('Cel mai mic', o.o2.min, '%', 1)}</div></section><section class="card"><div class="ch"><h3>Scăderi pe oră, în fiecare poziție</h3>${c.ok ? leg(r.date, n.date) : ''}</div>${c.ok ? bars([['Spate', r.rate.spate, 's1'], ['', n.rate.spate, 's2'], ['Lateral', r.rate.lateral, 's1'], ['', n.rate.lateral, 's2']]) : n.share == null ? '<p class="sm">Această noapte nu are date despre poziție.</p>' : bars([['Spate', n.rate.spate, 's2'], ['Lateral', n.rate.lateral, 's2']]) + (n.scored ? '' : '<p class="sm">Valori orientative, din prea puțin semnal.</p>')}</section></div>`,
  sunete: n => {
    const L = n.snore ? [...(n.snoreIv || [])].sort((a, b) => b.intensity - a.intensity).slice(0, 3) : [], T = n.snore ? n.talk || [] : [];
    const one = v => { const a0 = loudest(n, v), A = C1.sound(n, a0, a0 + 10, 44), mx = Math.max(.01, ...A); return `<div class="rec"><button type="button" class="ib" data-play="${a0}" aria-label="Ascultă sforăitul de la ${clock(n, v.from)}">${I('play', 18)}</button><div><b>Sforăit, ${clock(n, v.from)}</b><span>${dur(v.to - v.from)}, intensitate ${p0(v.intensity)}%</span></div><div class="wv" aria-hidden="true">${A.map(a => `<i style="height:${Math.max(6, a / mx * 100).toFixed(0)}%"></i>`).join('')}</div></div>`; };
    const said = v => `<div class="rec">${I('chat', 20)}<div><b>Vorbit în somn, ${clock(n, v.from)}</b><span>${dur(v.to - v.from)}, cuvintele nu se păstrează</span></div></div>`;
    return `<div class="g2"><section class="card"><h3>Sunetele nopții</h3>${n.snore ? `<div class="dw"><div data-sd></div>${list(partsOf(C1.sounds(n)))}</div><p class="sm">Liniște înseamnă fără sunet, nu fără scăderi de oxigen. ${SIMMIC}</p>` : `<p class="sm">${NOMIC}</p>`}</section><section class="card"><h3>Înregistrări</h3>${L.length || T.length ? `<div class="recs">${L.map(one).join('')}${T.map(said).join('')}</div><p class="sm">Sunet simulat, generat din intensitatea nopții demo. Nu este o înregistrare reală.</p>` : `<p class="sm">${n.snore ? 'Niciun moment de sforăit sau vorbit.' : 'Aici ar apărea cele mai puternice momente ale nopții. Prototipul nu are microfon.'}</p>`}</section></div>`;
  },
  puls: (n, o, st) => {
    const a = bk(n.hr, 0, n.n, 220, 'avg'), g = a.filter(v => v === v), lo = Math.min(...g), hi = Math.max(...g); let d = '', pen = 0; a.forEach((v, i) => { if (v !== v) { pen = 0; return; } d += `${pen ? 'L' : 'M'}${i} ${(4 + (hi - v) / (hi - lo || 1) * 92).toFixed(1)}`; pen = 1; });
    return `<section class="card"><h3>Puls</h3>${g.length ? `<div class="hrp"><svg viewBox="0 0 219 100" preserveAspectRatio="none" role="img" aria-label="Pulsul pe parcursul nopții, între ${Math.round(lo)} și ${Math.round(hi)} bpm"><path d="${d}"/></svg><span>${Math.round(hi)} bpm</span><span>${Math.round(lo)} bpm</span></div><div class="pte hrt"><span>${clock(n, 0)}</span><span>${clock(n, n.n / 2)}</span><span>${clock(n, n.n)}</span></div>` : '<p class="sm">Nu există semnal de puls.</p>'}<div class="sts">${st('În medie', o.hr.avg && { v: o.hr.avg }, ' bpm', 0, 'cât ai stat întins')}${st('Cel mai mare', o.hr.max, ' bpm')}${st('Cel mai mare salt', o.hr.jump, ' bpm', 0, o.hr.jump && `după o scădere, la ${clock(n, o.hr.jump.at)}`)}</div></section>`;
  },
  pozitii: (n, o) => {
    const pos = ['spate', 'stânga', 'dreapta', 'față'].filter(p => o.pos[p]);
    return `<section class="card"><div class="ch"><h3>Poziții în somn</h3>${pos.length ? `<div class="legend"><span><i style="background:var(--s2)"></i>pe spate</span><span><i style="background:var(--s1)"></i>pe o parte</span></div>` : ''}</div>
    <div class="s3d" data-3d><div>${I('bed', 34)}<b>Simularea 3D nu pornește aici</b><span>Browserul nu poate afișa grafică 3D. Pozițiile sunt pe bara de mai jos.</span></div></div>
    ${pos.length ? `<div class="ptl" aria-hidden="true">${n.pos.map(g => `<span data-seek="${g.from}" class="${g.p === 'spate' ? 'p-back' : g.p === 'ridicat' || g.p === 'necunoscut' ? 'p-none' : 'p-side'}" style="flex-grow:${g.to - g.from}"></span>`).join('')}</div><div class="pte"><span>${clock(n, 0)}</span><span></span><span>${clock(n, n.n)}</span></div><div class="stp"><button type="button" class="ib" data-step="-1" aria-label="Poziția anterioară">${I('right', 18)}</button><b data-seg aria-live="polite"></b><button type="button" class="ib" data-step="1" aria-label="Poziția următoare">${I('right', 18)}</button></div>` : '<p class="sm">Noaptea asta nu are date despre poziție.</p>'}</section>${posRow(n)}`;
  }
};
const VIEWS = [['oxigen', 'Oxigen'], ['sunete', 'Sunete'], ['puls', 'Puls'], ['pozitii', 'Poziții']];
const dropsOf = k => k === 1 ? 'scădere a oxigenului' : `${k && !(k % 100 > 0 && k % 100 < 20) ? 'de ' : ''}scăderi ale oxigenului`;
// Tags and tiredness for the evening of this night. Every change is saved at once.
const evening = k => { const v = S.j[k] || { tags: [], e: 3 }; return `<form class="card" data-ev><h3>Seara dinainte</h3><fieldset><legend>Ce a fost diferit?</legend><div class="chips">${TAGS.map(t => `<label class="chip"><input type="checkbox" value="${t}" ${v.tags.includes(t) ? 'checked' : ''}>${t}</label>`).join('')}</div></fieldset><fieldset><legend>Cât de obosit te-ai trezit? 1 înseamnă odihnit</legend><div class="seg five">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="e" value="${n}" ${n === v.e ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset><p class="sm"><span data-sv aria-live="polite">${S.j[k] ? 'Salvat în jurnal.' : 'Se salvează când alegi ceva.'}</span> Arată ce coincide cu nopțile mai grele, nu ce le cauzează.</p></form>`; };
function bindEvening(el, k) { const q = $('[data-ev]', el); q.onsubmit = e => e.preventDefault(); q.onchange = async () => { await saveJ(k, { tags: $$('input[type=checkbox]:checked', q).map(x => x.value), e: +$('[name=e]:checked', q).value }); $('[data-sv]', q).textContent = 'Salvat în jurnal.'; }; }

Pages.jurnal = { t: 'Jurnal', i: 'book', r: el => {
  const n = S.cur, z = S.slp;
  if (!n && !z) { el.innerHTML = `<section class="relief first"><div class="sky cover" data-slot="relief-mountains"><canvas></canvas></div><div class="ttl"><h1>Jurnalul începe după prima noapte</h1><p class="sub">Aici vei vedea noaptea trecută și ce s-a schimbat față de nopțile tale.</p>${startBtns}<p class="sub">Nopțile rămân doar în acest browser.</p></div></section>`; Art.slot($('.sky', el)); Peaks.draw($('.sky canvas', el), 'day'); return; }
  const E = entries(), at = E.findIndex(e => z ? e.s === z : e.n === n), me = E[at];
  const top = head(`Noaptea de ${me.date}`, z ? `${hhmm(z.from)}–${hhmm(z.to)}` : span(n) + (isSim(n) ? '<span class="simn"> · date simulate</span>' : ''), `<div class="row"><button type="button" class="ib pv" data-mv="-1" aria-label="Noaptea anterioară" ${at ? '' : 'disabled'}>${I('chev', 18)}</button><button type="button" class="ib" data-mv="1" aria-label="Noaptea următoare" ${at < E.length - 1 ? '' : 'disabled'}>${I('chev', 18)}</button><button type="button" class="ib" data-cal aria-label="Alege din calendar">${I('cal', 18)}</button></div>`);
  const bind = () => { $$('[data-mv]', el).forEach(b => b.onclick = () => openE(E[at + +b.dataset.mv])); $('[data-cal]', el).onclick = () => { const d = sheet(`<h3>Alege noaptea</h3>${calendar(E)}`); bindCal(d, E, () => d.close()); }; bindEvening(el, me.key); };
  if (z) {
    el.innerHTML = top + `<section class="night"><div class="jh">${ring(me.dur)}<div class="jv"><div><b>${hm(me.dur)}</b><span>între pornire și oprire</span></div><div><b>${hhmm(z.from)}</b><span>pornit</span></div><div><b>${hhmm(z.to)}</b><span>oprit</span></div></div></div></section><section class="card"><h3>Doar cronometrul</h3><p>Noaptea asta a fost măsurată fără senzor, deci nu are oxigen, puls sau poziții.</p><div class="row"><button type="button" class="btn" data-go="dispozitiv">Vezi senzorul</button><button type="button" class="btn" data-dz>Șterge noaptea</button></div></section>${evening(me.key)}`; bind();
    $('[data-dz]', el).onclick = async () => { if (!await dialog('Ștergi noaptea?', `<p>Timpul din ${me.date} dispare din acest browser.</p>`, 'Șterge noaptea', true)) return; S.sl = S.sl.filter(x => x !== z); await DB.set('somn', S.sl); S.pick(); nav('jurnal', true); }; return;
  }
  const s = story(), c = cmp(), r = S.ref, o = C1.overview(n), e = [...n.events].sort((a, b) => a.min - b.min)[0], see = q => { S.at = q; nav('noaptea'); }, k = n.events.length;
  const num = (x, d) => x == null ? '–' : d ? f(Math.round(x * 10) / 10) : Math.round(x), st = (l, p, u, d, note) => p && p.at != null ? `<button type="button" class="st" data-at="${p.at}"><span>${l}</span><b>${num(p.v, d)}<small>${u}</small></b><em>${note || `la ${clock(n, p.at)}`} ${I('right', 13)}</em></button>` : `<div class="st"><span>${l}</span><b>${num(p?.v, d)}<small>${p ? u : ''}</small></b><em>${note || 'fără date'}</em></div>`;
  el.innerHTML = top + `<section class="night"><div class="jh">${ring(o.sleep)}<div class="jv"><div><b data-sleep>${hm(o.sleep)}</b><span>timp petrecut întins</span></div><div><b>${k}</b><span>${dropsOf(k)}</span></div></div></div><div class="nh"><h2>Oxigenul nopții</h2>${e ? `<button type="button" class="btn" data-deep aria-label="Cea mai adâncă scădere, ${Math.round(e.min)}% la ${clock(n, e.at)}: vezi momentul">Cea mai adâncă ${I('right', 15)}</button>` : ''}</div><div class="ridge"></div></section>
    <a class="card fnd" href="#${s.go[0]}"><div><h2>${s.h}</h2><p>${s.l}</p></div><p class="why">${s.p}</p><span class="go">${s.go[1]}</span>${I('chev', 18)}</a>
    <div class="g6">${kpi('moon', 'La culcare', clock(n, o.from), '', 'prima dată întins')}${kpi('sun', 'Trezire', clock(n, o.to), '', 'ultima dată întins')}${kpi('bed', 'Ridicat din pat', o.up ? hm(o.up) : '0 min', '', 'peste noapte')}${kpi('drop', 'Cel mai mic oxigen', n.min == null ? '–' : Math.round(n.min), '%', `${f(n.low)} min sub 90%, estimat`)}${kpi('heart', 'Puls mediu', n.hrAvg == null ? '–' : Math.round(n.hrAvg), ' bpm', r?.hrAvg ? `${Math.round(r.hrAvg)} bpm pe ${r.short}` : 'peste toată noaptea')}${kpi('mic', 'Sforăit', n.snore ? dur(C1.sounds(n).snore) : '–', '', n.snore ? 'sunet simulat' : 'nu este măsurat')}</div>
    ${seg('v', VIEWS, S.jv || 'oxigen')}<div class="stack" data-view></div>
    ${evening(n.key)}
    ${sleepRow(n)}
    <div class="g2"><div class="card"><h3>Ce faci mai departe</h3><div><a class="step" href="#noaptea">${I('wave')}<span><b>Vezi toate semnalele</b>Oxigen, puls, poziție și sunet, pe aceeași oră</span>${I('chev', 16)}</a>${steps(n).map(x => `<a class="step" href="#${x[3]}">${I(x[0])}<span><b>${x[1]}</b>${esc(x[2])}</span>${I('chev', 16)}</a>`).join('')}</div></div><div class="stack">${askLink(7)}${askLink(0)}</div></div>`;
  bind(); ridge($('.ridge', el), n, see); drawSleepRow(el, n); const dp = $('[data-deep]', el); if (dp) dp.onclick = () => see(e.at);
  const box = $('[data-view]', el), show = v => {
    S.jv = v; Pose3D.close(); Snore.stop(); $$('[data-v]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); box.innerHTML = NightView[v](n, o, st, c, r);
    $$('[data-at]', box).forEach(b => b.onclick = () => see(+b.dataset.at));
    if (v === 'sunete' && n.snore) donut($('[data-sd]', box), partsOf(C1.sounds(n)), 'întins');
    $$('[data-play]', box).forEach(b => b.onclick = () => { if (b.classList.contains('on')) return Snore.stop(); Snore.play(n, +b.dataset.play, 10, () => { b.classList.remove('on'); b.innerHTML = I('play', 18); }); if (Snore.src) { b.classList.add('on'); b.innerHTML = I('pause', 18); } });
    if (v !== 'pozitii') return; drawPos(box, n); Pose3D.open($('[data-3d]', box), n);
    // One position is chosen at a time: press it on the timeline, or step through them.
    const G = $$('[data-seek]', box), stp = $$('[data-step]', box); let i3 = 0;
    const seek = i => { i3 = i; const g = n.pos[i]; G.forEach((x, q) => x.classList.toggle('on', q === i)); $('[data-seg]', box).textContent = `${g.p}, ${clock(n, g.from)}–${clock(n, g.to)}`; stp[0].disabled = i === 0; stp[1].disabled = i === G.length - 1; try { Pose3D.api?.seek?.(g.from); } catch (x) { console.warn('Sleep3D', x); } };
    G.forEach((x, i) => x.onclick = () => seek(i)); stp.forEach(b => b.onclick = () => seek(i3 + +b.dataset.step)); if (G.length) seek(0);
  };
  $$('[data-v]', el).forEach(b => b.onclick = () => show(b.dataset.v)); show(S.jv || 'oxigen');
} };
