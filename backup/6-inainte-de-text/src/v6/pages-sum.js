/* Sumar: one night in a few numbers, the sleeping positions and the place of the 3D simulation */
const hm = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
// The 3D simulation comes from src/v6/sleep3d.js when that file exists. Its contract is in data/README.md.
const Pose3D = { box: null, api: null,
  open(el, n) { this.close(); this.box = el; if (typeof Sleep3D === 'undefined') return; const w = el.innerHTML; el.innerHTML = ''; el.classList.add('live');
    try { this.api = Sleep3D.mount(el, { positions: n.pos.map(g => ({ p: g.p, from: g.from, to: g.to })), duration: n.n, start: n.start }); } catch (e) { console.warn('Sleep3D', e); el.innerHTML = w; el.classList.remove('live'); } },
  close() { try { this.api?.destroy(); } catch (e) { console.warn('Sleep3D', e); } this.api = this.box = null; } };
const SumarPage = { t: 'Sumar', i: 'bed', g: 'Nopți', r: el => {
  const n = S.cur; if (!n) { el.innerHTML = head('Sumarul nopții', 'Somn, puls și oxigen') + none('Nicio noapte de rezumat', 'Înregistrează, importă sau deschide nopțile demo.'); return; }
  const o = C1.overview(n), num = (x, d) => x == null ? '–' : d ? f(Math.round(x * 10) / 10) : Math.round(x), at = p => p ? `la ${clock(n, p.at)}` : 'fără semnal';
  const stat = (l, p, u, d, note) => p && p.at != null ? `<button type="button" class="st" data-at="${p.at}"><span>${l}</span><b>${num(p.v, d)}<small>${u}</small></b><em>${note || at(p)} ${I('right', 13)}</em></button>` : `<div class="st"><span>${l}</span><b>${num(p?.v, d)}<small>${p ? u : ''}</small></b><em>${note || 'fără date'}</em></div>`;
  const sn = o.snore, pos = ['spate', 'stânga', 'dreapta', 'față'].filter(p => o.pos[p]), L = S.nights.slice(-14), O = L.map(x => [x, C1.overview(x).sleep]), top = Math.max(...O.map(x => x[1]), 3600);
  el.innerHTML = head('Sumarul nopții', `${n.date}, ${span(n)}`, `<div class="row"><select aria-label="Alege noaptea" data-n>${nopt(n)}</select></div>`)
    + (n.scored ? '' : `<p class="pill warn">${I('alert', 15)} ${f(n.usable)} ore cu semnal bun. Valorile sunt doar din acea parte a nopții.</p>`)
    + `<div class="g2 sm-top"><section class="card"><h3>Durata somnului</h3><b class="big" data-sleep>${hm(o.sleep)}</b><p class="sm">Estimată: timpul petrecut întins. Senzorii nu pot deosebi somnul de repaus.</p><div class="mini"><div><b>${clock(n, o.from)}</b><span>ora de culcare</span></div><div><b>${clock(n, o.to)}</b><span>ora de trezire</span></div><div><b>${hm(o.up)}</b><span>în picioare noaptea</span></div></div></section>
    <section class="card"><h3>Sunetele nopții</h3>${sn ? `<div class="dw"><div data-sd></div>${list(partsOf(C1.sounds(n)))}</div>${sn.loud ? `<p class="sm">Cel mai tare sforăit: ${clock(n, sn.loud.from)}–${clock(n, sn.loud.to)}, intensitate ${p0(sn.loud.intensity)}%.</p>` : ''}<p class="sm">Liniște înseamnă fără sunet, nu fără scăderi de oxigen. ${SIMMIC}</p>` : `<p class="sm">${NOMIC}</p>`}</section></div>
    <div class="g2"><section class="card"><h3>Puls</h3><div class="sts">${stat('În medie', o.hr.avg && { v: o.hr.avg }, ' bpm', 0, 'cât ai stat întins')}${stat('Cel mai mare', o.hr.max, ' bpm')}${stat('Cel mai mare salt', o.hr.jump, ' bpm', 0, o.hr.jump && `după o scădere, ${at(o.hr.jump)}`)}</div></section>
    <section class="card"><h3>Oxigen</h3><div class="sts">${stat('În medie', o.o2.avg && { v: o.o2.avg }, '%', 1, 'estimat, necalibrat')}${stat('Cel mai mare', o.o2.max, '%', 1)}${stat('Cel mai mic', o.o2.min, '%', 1)}</div></section></div>
    <section class="card"><div class="ch"><h3>Poziții în somn</h3>${pos.length ? `<div class="legend"><span><i style="background:var(--s2)"></i>pe spate</span><span><i style="background:var(--s1)"></i>pe o parte</span></div>` : ''}</div>
    <div class="s3d" data-3d><div>${I('bed', 34)}<b>Simulare 3D în pregătire</b><span>Aici vor apărea pozițiile corpului din noaptea aleasă.</span></div></div>
    ${pos.length ? `<div class="ptl" aria-hidden="true">${n.pos.map(g => `<span data-seek="${g.from}" class="${g.p === 'spate' ? 'p-back' : g.p === 'ridicat' || g.p === 'necunoscut' ? 'p-none' : 'p-side'}" style="flex-grow:${g.to - g.from}" ></span>`).join('')}</div><div class="pte"><span>${clock(n, 0)}</span><span></span><span>${clock(n, n.n)}</span></div><div class="stp"><button type="button" class="ib" data-step="-1" aria-label="Poziția anterioară">${I('right', 18)}</button><b data-seg aria-live="polite"></b><button type="button" class="ib" data-step="1" aria-label="Poziția următoare">${I('right', 18)}</button></div>` : '<p class="sm">Noaptea asta nu are date despre poziție.</p>'}</section>
    ${posRow(n)}
    ${L.length > 1 ? `<section class="card"><h3>${L.length === S.nights.length ? 'Toate nopțile' : `Ultimele ${L.length} nopți`}: durata somnului</h3><div class="slp">${O.map(([x, s]) => `<button type="button" data-o="${x.id}" ${x === n ? 'aria-current="true"' : ''} aria-label="${x.date}: ${hm(s)}"><span>${x.short}</span><i><u style="--v:${s / top}"></u></i><b>${f(Math.round(s / 360) / 10)} h</b></button>`).join('')}</div></section>` : ''}`;
  $('[data-n]', el).onchange = e => { S.pick(e.target.value); nav('sumar', true); };
  $$('[data-o]', el).forEach(b => b.onclick = () => { S.pick(b.dataset.o); nav('sumar', true); });
  $$('[data-at]', el).forEach(b => b.onclick = () => { S.at = +b.dataset.at; nav('noaptea'); });
  if (sn) donut($('[data-sd]', el), partsOf(C1.sounds(n)), 'întins'); drawPos(el, n);
  Pose3D.open($('[data-3d]', el), n);
  // One position is chosen at a time: press it on the timeline, or step through them.
  const G = $$('[data-seek]', el), stp = $$('[data-step]', el); let at3 = 0;
  const seek = i => { at3 = i; const g = n.pos[i]; G.forEach((x, k) => x.classList.toggle('on', k === i)); $('[data-seg]', el).textContent = `${g.p}, ${clock(n, g.from)}–${clock(n, g.to)}`; stp[0].disabled = i === 0; stp[1].disabled = i === G.length - 1; try { Pose3D.api?.seek?.(g.from); } catch (e) { console.warn('Sleep3D', e); } };
  G.forEach((x, i) => x.onclick = () => seek(i)); stp.forEach(b => b.onclick = () => seek(at3 + +b.dataset.step)); if (G.length) seek(0);
} };

/* ---------- sleeper profile, snoring and quiet time: shared by Azi, Sumar and Nopțile mele ---------- */
const POSN = { spate: 'Pe spate', 'stânga': 'Pe stânga', dreapta: 'Pe dreapta', ambele: 'Pe ambele părți', lateral: 'Pe o parte', 'față': 'Pe burtă', mixt: 'În mai multe poziții' };
const SNDN = { liniste: 'în liniște', sforait: 'cu sforăit', vorbit: 'cu vorbit în somn', ambele: 'cu sforăit și vorbit' };
const profN = p => `${POSN[p.position]}, ${p.sound ? SNDN[p.sound] : 'sunet nemăsurat'}`;
const dur = s => s > 0 && s < 60 ? `${Math.round(s)} s` : hm(s), pcs = (a, b) => b ? (a > 0 && a / b < .01 ? 'sub 1' : p0(a / b)) + '%' : '–';
const SK = [['snore', 'Sforăit', 'var(--q1)'], ['talk', 'Vorbit', 'var(--q2)'], ['quiet', 'Liniște', 'var(--q3)']];
const sleg = `<div class="legend">${SK.map(([, l, c]) => `<span><i style="background:${c}"></i>${l.toLowerCase()}</span>`).join('')}</div>`;
const list = P => `<ul class="dl">${P.map(p => `<li><i style="background:${p.c}"></i><span>${p.l}</span><b>${dur(p.v)}</b><em>${pcs(p.v, P.sum)}</em></li>`).join('')}</ul>`;
const partsOf = s => { const P = SK.map(([k, l, c]) => ({ l, v: s[k], c, tip: `<b>${l}</b><br>${dur(s[k])}, ${pcs(s[k], s.sec)}` })); P.sum = s.sec; return P; };
const donut = (el, P, sub) => chart(el, () => ['Donut', { parts: [...P], mid: hm(P.sum), sub, label: P.map(p => `${p.l}: ${dur(p.v)}, ${pcs(p.v, P.sum)}`).join('. ') }]);
const NOMIC = 'Sunetul nu este măsurat: prototipul nu are microfon.', SIMMIC = 'Sunet simulat. Prototipul nu are microfon.';
const nightBar = (n, s) => { if (!n) return { s, tip: `<b>${s}</b><br>Fără înregistrare` }; const x = C1.sounds(n), h = v => v / 3600; return x.measured ? { s, snore: h(x.snore), talk: h(x.talk), quiet: h(x.quiet), tip: `<b>${n.date}</b>${SK.map(([k, l]) => `<br>${l} ${dur(x[k])}`).join('')}` } : { s, none: h(x.sec), tip: `<b>${n.date}</b><br>Sunet nemăsurat` }; };

// Why the share of snoring moved. "Because" only when the position explains it: the rate on the back stayed, the time on the back changed.
function soundStory(w, v, p) {
  const a = w.sum, b = v.sum; if (!p.sound) return 'Sunetul nu este măsurat, deci profilul arată doar poziția.'; const x = a.snore / a.sec, A = a.pos.spate, sh = q => q.snore / q.sec;
  if (!b || v.measured < C1.PROFILE.nights || w.measured < C1.PROFILE.nights) return `Sforăitul ocupă ${p0(x)}% din timp.`;
  const y = b.snore / b.sec, B = b.pos.spate, d = x - y; if (Math.abs(d) < .05) return `Sforăi cam la fel de mult ca în săptămâna dinainte: ${p0(x)}% din timp.`;
  const same = A?.sec > 1800 && B?.sec > 1800 && Math.abs(sh(A) - sh(B)) < .05 && Math.sign(A.sec / a.sec - B.sec / b.sec) === Math.sign(d);
  return same ? `Sforăi mai ${d < 0 ? 'puțin fiindcă stai mai puțin' : 'mult fiindcă stai mai mult'} pe spate. Pe spate, sforăitul a rămas aproape la fel: <b>${p0(sh(A))}% din timp</b>, față de ${p0(sh(B))}%.` : `Sforăitul ocupă ${p0(x)}% din timp, față de ${p0(y)}% în săptămâna dinainte.`;
}
// The row in Azi.
const sleepRow = n => {
  const w = C1.week(S.nights, n), v = C1.week(S.nights, n, 1), p = C1.profile(w.nights), one = C1.profile([n]), s = C1.sounds(n), t = w.sum, last = n === S.nights[S.nights.length - 1], avg = k => hm(t[k] / w.measured);
  return `<div class="prow"><section class="card" data-prof><span class="tag">${I('bed', 16)} Profilul tău de somn</span>${p ? `<b class="pnm">${profN(p)}</b><p class="sm">${p.provisional ? `Provizoriu: ${p.nights === 1 ? 'o singură noapte' : p.nights + ' nopți'} cu date, din cel puțin ${C1.PROFILE.nights}.` : `Din ultimele 7 nopți, până pe ${n.date}.`}</p><p>${soundStory(w, v, p)}</p>${p.nights > 1 && one ? `<p class="sm">${one.position === p.position && one.sound === p.sound ? `Noaptea de ${n.date} se potrivește cu profilul.` : `Noaptea de ${n.date}: ${profN(one).toLowerCase()}.`}</p>` : ''}` : `<b class="pnm">Încă nu se știe</b><p class="sm">Profilul apare după o noapte cu cel puțin ${C1.PROFILE.hours} ore în care se știe poziția corpului.</p>`}
    <div class="row end"><button type="button" class="btn pri" data-go="nopti">Vezi istoricul somnului ${I('right', 15)}</button><button type="button" class="btn" data-profs>Toate profilurile</button></div></section>
    <section class="card" data-night><h3>${last ? `Ultima noapte, ${n.short}` : `Noaptea de ${n.date}`}</h3>${s.measured ? `<div data-d></div>${list(partsOf(s))}<p class="sm">Liniște înseamnă fără sunet, nu fără scăderi de oxigen. Sunet simulat.</p>` : `<p class="sm">${NOMIC}</p>`}</section>
    <section class="card" data-week><h3>Ultimele 7 nopți</h3>${t ? `<div class="wk2"><div><b>${hm(t.snore)}</b><span>sforăit, ${avg('snore')} pe noapte</span></div><div><b>${hm(t.quiet)}</b><span>liniște, ${avg('quiet')} pe noapte</span></div></div><div data-w></div>${sleg}${w.evenings < 7 || w.measured < w.nights.length ? `<p class="sm">${w.evenings} din 7 nopți înregistrate${w.measured < w.nights.length ? `, ${w.measured} cu sunet` : ''}.</p>` : ''}` : `<p class="sm">${NOMIC}</p>`}</section></div>`;
};
function drawSleepRow(el, n) {
  const w = C1.week(S.nights, n), d = $('[data-night] [data-d]', el), c = $('[data-week] [data-w]', el); if (d) donut(d, partsOf(C1.sounds(n)), 'întins');
  if (c) chart(c, () => ['SoundNights', { h: 170, nights: w.days.map(x => nightBar(x.n, String(x.day))), pick: i => { const x = w.days[i].n; if (x) { S.pick(x.id); nav('sumar'); } }, label: `Ore de sforăit și liniște în ultimele 7 nopți: ${w.days.filter(x => x.n).map(x => { const s = C1.sounds(x.n); return `${x.n.short} ${s.measured ? `${hm(s.snore)} sforăit, ${hm(s.quiet)} liniște` : 'sunet nemăsurat'}`; }).join('; ')}` }]);
  $('[data-profs]', el).onclick = () => allProfiles(C1.profile(w.nights));
}
function allProfiles(p) {
  const cnt = {}, N = S.nights.map(n => C1.profile([n])).filter(Boolean), none = N.filter(x => !x.sound).length, P = C1.PROFILE, SS = [['liniste', 'Liniște'], ['sforait', 'Sforăit'], ['vorbit', 'Vorbit'], ['ambele', 'Ambele']]; N.forEach(x => { const k = x.position + x.sound; cnt[k] = (cnt[k] || 0) + 1; });
  const rows = ['spate', 'stânga', 'dreapta', 'ambele', 'față', 'mixt']; if (N.some(x => x.position === 'lateral') || p?.position === 'lateral') rows.splice(4, 0, 'lateral');
  sheet(`<h3>Toate profilurile</h3><p class="sm">Un profil este o poziție și un sunet. Cifra arată câte nopți ai avut în fiecare.${p ? ` Al tău acum: <b>${profN(p).toLowerCase()}</b>.` : ''}</p><table class="pt"><thead><tr><td></td>${SS.map(([, l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${POSN[r]}</th>${SS.map(([k]) => { const me = p && p.position === r && p.sound === k; return `<td${me ? ' class="me"' : ''}><span>${cnt[r + k] || '·'}</span>${me ? '<em>acum</em>' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${none ? `<p class="sm">${none === 1 ? 'O noapte nu are' : none + ' nopți nu au'} sunet măsurat și nu ${none === 1 ? 'apare' : 'apar'} în tabel.</p>` : ''}<p class="sm">Poziția: cel puțin ${p0(P.position)}% din timp. Sforăit: cel puțin ${p0(P.snore)}% din timp. Vorbit: în medie cel puțin ${P.talks} episoade pe noapte. Limitele sunt alese de noi, nu sunt medicale, iar niciun profil nu este mai bun decât altul.</p>`);
}
// Nopțile mele: snoring over time, next to snoring on the back alone.
const historyCards = () => { const L = S.nights.slice(-14), M = L.filter(n => C1.sounds(n).measured); return !L.length ? '' : !M.length ? `<div class="card"><h3>Sforăit și liniște</h3><p class="sm">${NOMIC}</p></div>` : `<div class="g2">${M.length > 1 ? `<section class="card"><h3>Cât din timp sforăi</h3><div data-share></div><p class="sm" data-why></p></section>` : ''}<section class="card"><h3>Ore pe noapte</h3><div data-hist></div>${sleg}<p class="sm">Apasă pe o noapte ca să-i vezi sumarul. Sunet simulat.</p></section></div>`; };
function drawHistory(el) {
  const L = S.nights.slice(-14), a = $('[data-share]', el), b = $('[data-hist]', el);
  if (b) chart(b, () => ['SoundNights', { h: 220, nights: L.map(n => nightBar(n, n.short.split(' ')[0])), pick: i => { S.pick(L[i].id); nav('sumar'); }, label: `Ore de sforăit, vorbit și liniște în ${L.length} nopți` }]);
  if (!a) return; const t0 = L[0].start, day = n => Math.round((n.start - t0) / 864e5), pts = L.map(n => { const s = C1.sounds(n), k = s.pos.spate; return { day: day(n), d: n.date, all: s.measured ? s.snore / s.sec : null, back: s.measured && k?.sec >= 1800 ? k.snore / k.sec : null }; }), D = Math.max(1, pts[pts.length - 1].day), ok = pts.filter(p => p.all != null && p.back != null), q = v => v == null ? '–' : p0(v) + '%';
  chart(a, W => { const st = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30].find(s => s * (W - 134) / D >= 58) || D, ticks = []; for (let d = D; d >= 0; d -= st) ticks.unshift([d, C1.dateS(L[L.length - 1].start - (D - d) * 864e5)]); return ['Share', { pts, D, ticks, lines: [{ k: 'back', c: 'var(--s2)', name: 'doar pe spate' }, { k: 'all', c: 'var(--q1)', name: 'toată noaptea' }], tip: p => `<b>${p.d}</b><br>Toată noaptea ${q(p.all)}<br>Doar pe spate ${q(p.back)}`, label: ok.length ? `Timp cu sforăit. Toată noaptea: de la ${q(ok[0].all)} la ${q(ok[ok.length - 1].all)}. Doar pe spate: de la ${q(ok[0].back)} la ${q(ok[ok.length - 1].back)}.` : 'Timp cu sforăit' }]; });
  if (ok.length > 4) { const m = (A, k) => A.reduce((s, p) => s + p[k], 0) / A.length, h = ok.length >> 1, x = ok.slice(0, h), y = ok.slice(-h), da = m(y, 'all') - m(x, 'all'), db = m(y, 'back') - m(x, 'back'); $('[data-why]', el).textContent = Math.abs(da) > .08 && Math.abs(db) < .05 ? `Pe spate sforăi la fel de mult. Totalul ${da < 0 ? 'scade' : 'crește'} fiindcă stai mai ${da < 0 ? 'puțin' : 'mult'} pe spate.` : 'Linia pentru toată noaptea se mișcă și când schimbi doar poziția. Cea pentru spate, nu.'; }
}
// Sumar: time and sounds in each position.
const PK = [['spate', 'Pe spate', 'var(--s2)'], ['stânga', 'Pe stânga', 'var(--s1)'], ['dreapta', 'Pe dreapta', '#8ea4f5'], ['lateral', 'Pe o parte', 'var(--s1)'], ['față', 'Pe burtă', '#5a5f86'], ['necunoscut', 'Necunoscută', 'var(--trk2)']];
const posRow = n => { const s = C1.sounds(n); return !s.known ? '' : `<div class="g2"><section class="card"><h3>Timpul în fiecare poziție</h3><div class="dw"><div data-pd></div>${list(posParts(s))}</div>${s.sides ? '' : '<p class="sm">Stânga și dreapta se pot deosebi după ce salvezi poziția pe stânga, în Dispozitiv.</p>'}</section><section class="card"><h3>Sunetele în fiecare poziție</h3>${s.measured ? `<div data-ps></div>${sleg}<p class="sm">Lungimea arată timpul petrecut în poziție. Sunet simulat.</p>` : `<p class="sm">${NOMIC}</p>`}</section></div>`; };
const posParts = s => { const P = PK.filter(([k]) => s.pos[k]?.sec).map(([k, l, c]) => ({ k, l, v: s.pos[k].sec, c, tip: `<b>${l}</b><br>${dur(s.pos[k].sec)}, ${pcs(s.pos[k].sec, s.sec)}` })); P.sum = s.sec; return P; };
function drawPos(el, n) {
  const s = C1.sounds(n), a = $('[data-pd]', el), b = $('[data-ps]', el); if (a) donut(a, posParts(s), 'întins');
  if (b) chart(b, () => { const R = posParts(s).map(p => { const q = s.pos[p.k]; return { l: p.l, snore: q.snore / 3600, talk: q.talk / 3600, quiet: q.quiet / 3600, note: `sforăit ${pcs(q.snore, q.sec)}`, tip: `<b>${p.l}</b>${SK.map(([k, l]) => `<br>${l} ${dur(q[k])}`).join('')}` }; }); return ['PosSound', { rows: R, label: R.map(r => `${r.l}: ${r.note}`).join('. ') }]; });
}
