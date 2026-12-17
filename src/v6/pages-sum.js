/* The 3D figure, the sleeper profile, snoring and positions: pieces used by Jurnal and Statistici */
const hm = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
// The 3D simulation comes from src/v6/sleep3d.js when that file exists. Its contract is in data/README.md.
const Pose3D = { box: null, api: null,
  open(el, n) { this.close(); this.box = el; if (typeof Sleep3D === 'undefined') return; const w = el.innerHTML; el.innerHTML = ''; el.classList.add('live');
    try { this.api = Sleep3D.mount(el, { positions: n.pos.map(g => ({ p: g.p, from: g.from, to: g.to })), duration: n.n, start: n.start }); } catch (e) { console.warn('Sleep3D', e); el.innerHTML = w; el.classList.remove('live'); } },
  close() { try { this.api?.destroy(); } catch (e) { console.warn('Sleep3D', e); } this.api = this.box = null; } };
/* ---------- sleeper profile, snoring and quiet time: used by Jurnal and Statistici ---------- */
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
/* ---------- the sleeper, seen from above: one drawing per position, with the sounds next to the head ---------- */
const Fig = (() => {
  const l = (d, w, c) => `<path d="${d}" stroke="${c}" stroke-width="${w}"/>`, head = (x, c) => `<circle cx="${x}" cy="28" r="11" fill="${c}"/>`;
  const up = (c, face) => l('M33 56L27 84M63 56L69 84', 7, c) + l('M42 86L40 112M54 86L56 112', 11, c) + l('M48 56V80', 27, c) + head(48, c) + (face ? '<path d="M44 28h.1M52 28h.1" stroke="#fff" stroke-width="3"/><path d="M45.500 33q2.500 2 5 0" stroke="#fff" stroke-width="1.600"/>' : '');
  const side = c => l('M45 84L62 92L52 112', 11, c) + l('M50 56L67 63', 7, c) + l('M46 54Q42 68 45 82', 20, c) + head(47, c) + '<path d="M53 27h.1" stroke="#fff" stroke-width="3"/>' + `<path d="M57.500 28.500l1.600 2" stroke="${c}" stroke-width="3"/>`, flip = s => `<g transform="matrix(-1 0 0 1 96 0)">${s}</g>`, two = (a, b) => `<g transform="translate(-13 26) scale(.74)">${a}</g><g transform="translate(35 26) scale(.74)">${b}</g>`;
  const B = 'var(--s2)', A = 'var(--s1)', F = '#5a5f86', P = { spate: () => up(B, 1), 'stânga': () => side(A), dreapta: () => flip(side(A)), ambele: () => two(flip(side(A)), side(A)), lateral: () => two(flip(side(A)), side(A)), 'față': () => l('M35 54L24 40M61 54L72 40', 7, F) + up(F).replace(/<path d="M33[^>]*>/, ''), mixt: () => two(up(B, 1), side(A)) };
  const wave = '<g stroke="var(--q1)" stroke-width="3.500"><path d="M74 24q4 5 0 10"/><path d="M80 19q8 10 0 20"/><path d="M86 14q12 15 0 30"/></g>', talk = y => `<path d="M72 ${y}h16a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-9l-6 5v-5h-1a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z" fill="var(--q2)"/>`, mute = '<g stroke="var(--k2)" stroke-width="2.600"><path d="M80 16v10"/><path d="M74 25q1 7 6 7t6-7M80 32v6"/><path d="M71 15l18 22"/></g>';
  const S0 = { sforait: wave, vorbit: talk(16), ambele: wave + talk(48), liniste: '' };
  return (p, small) => `<svg class="fig${small ? ' sm' : ''}" viewBox="${small ? '10 8 88 112' : '0 0 96 124'}" aria-hidden="true">${small ? '' : '<rect x="2" y="2" width="92" height="120" rx="16" class="bed"/><rect x="18" y="11" width="60" height="34" rx="11" class="pil"/>'}<g fill="none" stroke-linecap="round" stroke-linejoin="round">${p ? P[p.position]() + (p.sound ? S0[p.sound] : mute) : ''}</g></svg>`;
})();
// The card in Jurnal: how I sleep and how much I snore. Everything else is behind the button in its corner.
const sleepRow = n => {
  const w = C1.week(S.nights, n), p = C1.profile(w.nights), one = C1.profile([n]), s = C1.sounds(n), t = w.sum, last = n === S.nights[S.nights.length - 1], el = last ? 'Ultima noapte' : `Noaptea de ${n.short}`;
  const diff = p && one && p.nights > 1 && (one.position !== p.position || one.sound !== p.sound) ? `${el}: ${one.position !== p.position ? POSN[one.position].toLowerCase() : SNDN[one.sound] || 'sunet nemăsurat'}` : '', rows = SK.filter(([k]) => k !== 'talk' || ['vorbit', 'ambele'].includes(p?.sound));
  return `<section class="card prow${s.measured ? ' pd' : ''}" data-prof><button type="button" class="inf" data-profs aria-label="Despre profil">i</button><h3>Profilul tău de somn</h3>
    <div class="pw"><div class="pid">${p ? `${Fig(p)}<div><b class="pnm">${POSN[p.position]}</b><span class="psn">${p.sound ? SNDN[p.sound] : 'sunet nemăsurat'}</span>${p.provisional ? '<span class="pill">provizoriu</span>' : diff ? `<span class="pill">${diff}</span>` : ''}</div>` : `${Fig(null)}<div><b class="pnm">Încă nu se știe</b><span class="psn">Apare după prima noapte de ${C1.PROFILE.hours} ore</span></div>`}</div>
    ${s.measured ? '<div class="pdn" data-d></div>' : ''}
    ${t ? `<div class="pnu"><table><thead><tr><td></td><th scope="col">${el}</th><th scope="col">${w.measured === 1 ? 'O noapte' : w.measured + ' nopți'}, în medie</th></tr></thead><tbody>${rows.map(([k, l, c]) => `<tr><th scope="row"><i style="background:${c}"></i>${l}</th><td><b>${s.measured ? dur(s[k]) : '–'}</b></td><td><b>${dur(t[k] / w.measured)}</b></td></tr>`).join('')}</tbody></table>${s.measured ? `<div class="spl" aria-hidden="true">${rows.filter(([k]) => s[k]).map(([k, , c]) => `<i style="flex:${s[k]} 0 3px;background:${c}"></i>`).join('')}</div>` : ''}</div>` : ''}</div>
    <div class="ch"><button type="button" class="btn pri" data-go="statistici">Vezi istoricul ${I('right', 15)}</button>${t ? '<span class="sm">sunet simulat</span>' : ''}</div></section>`;
};
function drawSleepRow(el, n) {
  const w = C1.week(S.nights, n), v = C1.week(S.nights, n, 1), p = C1.profile(w.nights), d = $('.prow [data-d]', el); if (d) { const P = partsOf(C1.sounds(n)), Q = P.filter(x => x.l !== 'Vorbit' || ['vorbit', 'ambele'].includes(p?.sound)); Q.sum = P.sum; donut(d, Q, 'întins'); }
  $('[data-profs]', el).onclick = () => allProfiles(p, p ? `<p>${soundStory(w, v, p)}</p><p>${p.sound ? 'Liniște înseamnă fără sunet, nu fără scăderi de oxigen.' : 'Prototipul nu are microfon.'}</p>` : '');
}
function allProfiles(p, lead = '') {
  const cnt = {}, N = S.nights.map(n => C1.profile([n])).filter(Boolean), none = N.filter(x => !x.sound).length, P = C1.PROFILE, SS = [['liniste', 'Liniște'], ['sforait', 'Sforăit'], ['vorbit', 'Vorbit'], ['ambele', 'Ambele']]; N.forEach(x => { const k = x.position + x.sound; cnt[k] = (cnt[k] || 0) + 1; });
  const rows = ['spate', 'stânga', 'dreapta', 'ambele', 'față', 'mixt']; if (N.some(x => x.position === 'lateral') || p?.position === 'lateral') rows.splice(4, 0, 'lateral');
  sheet(`<h3>Profilul tău de somn</h3>${lead}<h3>Toate profilurile</h3><p class="sm">Câte nopți ai avut în fiecare.</p><table class="pt"><thead><tr><td></td>${SS.map(([, l]) => `<th scope="col">${l}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${POSN[r]}</th>${SS.map(([k]) => { const me = p && p.position === r && p.sound === k; return `<td${me ? ' class="me"' : ''}><span>${cnt[r + k] || '·'}</span>${me ? '<em>acum</em>' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${none ? `<p class="sm">${none === 1 ? 'O noapte nu are' : none + ' nopți nu au'} sunet măsurat și nu ${none === 1 ? 'apare' : 'apar'} în tabel.</p>` : ''}<p class="sm">Poziția: cel puțin ${p0(P.position)}% din timp. Sforăit: cel puțin ${p0(P.snore)}% din timp. Vorbit: în medie cel puțin ${P.talks} episoade pe noapte. Limitele sunt alese de noi, nu sunt medicale, iar niciun profil nu este mai bun decât altul.</p>`);
}
// Statistici: snoring over time, next to snoring on the back alone.
const historyCards = (k = 14) => { const L = S.nights.slice(-k), M = L.filter(n => C1.sounds(n).measured); return !L.length ? '' : !M.length ? `<div class="card"><h3>Sforăit și liniște</h3><p class="sm">${NOMIC}</p></div>` : `<div class="g2">${M.length > 1 ? `<section class="card"><h3>Cât din timp sforăi</h3><div data-share></div><p class="sm" data-why></p></section>` : ''}<section class="card"><h3>Ore pe noapte</h3><div data-hist></div>${sleg}<p class="sm">Apasă pe o noapte ca s-o deschizi în Jurnal. Sunet simulat.</p></section></div>`; };
function drawHistory(el, k = 14) {
  const L = S.nights.slice(-k), a = $('[data-share]', el), b = $('[data-hist]', el);
  if (b) chart(b, () => ['SoundNights', { h: 220, nights: L.map(n => nightBar(n, n.short.split(' ')[0])), pick: i => { S.pick(L[i].id); nav('jurnal'); }, label: `Ore de sforăit, vorbit și liniște în ${L.length} nopți` }]);
  if (!a) return; const t0 = L[0].start, day = n => Math.round((n.start - t0) / 864e5), pts = L.map(n => { const s = C1.sounds(n), k = s.pos.spate; return { day: day(n), d: n.date, all: s.measured ? s.snore / s.sec : null, back: s.measured && k?.sec >= 1800 ? k.snore / k.sec : null }; }), D = Math.max(1, pts[pts.length - 1].day), ok = pts.filter(p => p.all != null && p.back != null), q = v => v == null ? '–' : p0(v) + '%';
  chart(a, W => { const st = [1, 2, 3, 4, 5, 7, 10, 14, 21, 30].find(s => s * (W - 134) / D >= 58) || D, ticks = []; for (let d = D; d >= 0; d -= st) ticks.unshift([d, C1.dateS(L[L.length - 1].start - (D - d) * 864e5)]); return ['Share', { pts, D, ticks, lines: [{ k: 'back', c: 'var(--s2)', name: 'doar pe spate' }, { k: 'all', c: 'var(--q1)', name: 'toată noaptea' }], tip: p => `<b>${p.d}</b><br>Toată noaptea ${q(p.all)}<br>Doar pe spate ${q(p.back)}`, label: ok.length ? `Timp cu sforăit. Toată noaptea: de la ${q(ok[0].all)} la ${q(ok[ok.length - 1].all)}. Doar pe spate: de la ${q(ok[0].back)} la ${q(ok[ok.length - 1].back)}.` : 'Timp cu sforăit' }]; });
  if (ok.length > 4) { const m = (A, k) => A.reduce((s, p) => s + p[k], 0) / A.length, h = ok.length >> 1, x = ok.slice(0, h), y = ok.slice(-h), da = m(y, 'all') - m(x, 'all'), db = m(y, 'back') - m(x, 'back'); $('[data-why]', el).textContent = Math.abs(da) > .08 && Math.abs(db) < .05 ? `Pe spate sforăi la fel de mult. Totalul ${da < 0 ? 'scade' : 'crește'} fiindcă stai mai ${da < 0 ? 'puțin' : 'mult'} pe spate.` : 'Linia pentru toată noaptea se mișcă și când schimbi doar poziția. Cea pentru spate, nu.'; }
}
// Jurnal: time and sounds in each position.
const PK = [['spate', 'Pe spate', 'var(--s2)'], ['stânga', 'Pe stânga', 'var(--s1)'], ['dreapta', 'Pe dreapta', '#8ea4f5'], ['lateral', 'Pe o parte', 'var(--s1)'], ['față', 'Pe burtă', '#5a5f86'], ['necunoscut', 'Necunoscută', 'var(--trk2)']];
const posRow = n => { const s = C1.sounds(n); return !s.known ? '' : `<div class="g2"><section class="card"><h3>Timpul în fiecare poziție</h3><div class="dw"><div data-pd></div>${list(posParts(s))}</div>${s.sides ? '' : '<p class="sm">Stânga și dreapta se pot deosebi după ce salvezi poziția pe stânga, în Dispozitiv.</p>'}</section><section class="card"><h3>Sunetele în fiecare poziție</h3>${s.measured ? `<div data-ps></div>${sleg}<p class="sm">Lungimea arată timpul petrecut în poziție. Sunet simulat.</p>` : `<p class="sm">${NOMIC}</p>`}</section></div>`; };
const posParts = s => { const P = PK.filter(([k]) => s.pos[k]?.sec).map(([k, l, c]) => ({ k, l, v: s.pos[k].sec, c, tip: `<b>${l}</b><br>${dur(s.pos[k].sec)}, ${pcs(s.pos[k].sec, s.sec)}` })); P.sum = s.sec; return P; };
function drawPos(el, n) {
  const s = C1.sounds(n), a = $('[data-pd]', el), b = $('[data-ps]', el); if (a) donut(a, posParts(s), 'întins');
  if (b) chart(b, () => { const R = posParts(s).map(p => { const q = s.pos[p.k]; return { l: p.l, snore: q.snore / 3600, talk: q.talk / 3600, quiet: q.quiet / 3600, note: `sforăit ${pcs(q.snore, q.sec)}`, tip: `<b>${p.l}</b>${SK.map(([k, l]) => `<br>${l} ${dur(q[k])}`).join('')}` }; }); return ['PosSound', { rows: R, label: R.map(r => `${r.l}: ${r.note}`).join('. ') }]; });
}
