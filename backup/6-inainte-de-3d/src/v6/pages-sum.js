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
    <section class="card"><h3>Sforăit</h3>${sn ? `<b class="big">${hm(sn.secs)}</b>${bars2([['Pe spate', sn.back], ['Pe o parte', sn.side]])}${sn.loud ? `<p class="sm">Cel mai tare: ${clock(n, sn.loud.from)}–${clock(n, sn.loud.to)}, intensitate ${p0(sn.loud.intensity)}%.</p>` : ''}<p class="sm">Sunet simulat. Prototipul nu are microfon.</p>` : '<p class="sm">Lipsește: prototipul nu are microfon.</p>'}</section></div>
    <div class="g2"><section class="card"><h3>Puls</h3><div class="sts">${stat('În medie', o.hr.avg && { v: o.hr.avg }, ' bpm', 0, 'cât ai stat întins')}${stat('Cel mai mare', o.hr.max, ' bpm')}${stat('Cel mai mare salt', o.hr.jump, ' bpm', 0, o.hr.jump && `după o scădere, ${at(o.hr.jump)}`)}</div></section>
    <section class="card"><h3>Oxigen</h3><div class="sts">${stat('În medie', o.o2.avg && { v: o.o2.avg }, '%', 1, 'estimat, necalibrat')}${stat('Cel mai mare', o.o2.max, '%', 1)}${stat('Cel mai mic', o.o2.min, '%', 1)}</div></section></div>
    <section class="card"><div class="ch"><h3>Poziții în somn</h3>${pos.length ? `<div class="legend"><span><i style="background:var(--s2)"></i>pe spate</span><span><i style="background:var(--s1)"></i>pe o parte</span></div>` : ''}</div>
    <div class="s3d" data-3d><div>${I('bed', 34)}<b>Simulare 3D în pregătire</b><span>Aici vor apărea pozițiile corpului din noaptea aleasă.</span></div></div>
    ${pos.length ? `<div class="ptl" aria-hidden="true">${n.pos.map(g => `<span data-seek="${g.from}" class="${g.p === 'spate' ? 'p-back' : g.p === 'ridicat' || g.p === 'necunoscut' ? 'p-none' : 'p-side'}" style="flex-grow:${g.to - g.from}" ></span>`).join('')}</div><div class="pte"><span>${clock(n, 0)}</span><span></span><span>${clock(n, n.n)}</span></div><div class="stp"><button type="button" class="ib" data-step="-1" aria-label="Poziția anterioară">${I('right', 18)}</button><b data-seg aria-live="polite"></b><button type="button" class="ib" data-step="1" aria-label="Poziția următoare">${I('right', 18)}</button></div><div class="mini">${pos.map(p => `<div><b>${hm(o.pos[p])}</b><span>${p}, ${p0(o.pos[p] / o.sleep)}%</span></div>`).join('')}</div>` : '<p class="sm">Noaptea asta nu are date despre poziție.</p>'}</section>
    ${L.length > 1 ? `<section class="card"><h3>${L.length === S.nights.length ? 'Toate nopțile' : `Ultimele ${L.length} nopți`}: durata somnului</h3><div class="slp">${O.map(([x, s]) => `<button type="button" data-o="${x.id}" ${x === n ? 'aria-current="true"' : ''} aria-label="${x.date}: ${hm(s)}"><span>${x.short}</span><i><u style="--v:${s / top}"></u></i><b>${f(Math.round(s / 360) / 10)} h</b></button>`).join('')}</div></section>` : ''}`;
  $('[data-n]', el).onchange = e => { S.pick(e.target.value); nav('sumar', true); };
  $$('[data-o]', el).forEach(b => b.onclick = () => { S.pick(b.dataset.o); nav('sumar', true); });
  $$('[data-at]', el).forEach(b => b.onclick = () => { S.at = +b.dataset.at; nav('noaptea'); });
  Pose3D.open($('[data-3d]', el), n);
  // One position is chosen at a time: press it on the timeline, or step through them.
  const G = $$('[data-seek]', el), stp = $$('[data-step]', el); let at3 = 0;
  const seek = i => { at3 = i; const g = n.pos[i]; G.forEach((x, k) => x.classList.toggle('on', k === i)); $('[data-seg]', el).textContent = `${g.p}, ${clock(n, g.from)}–${clock(n, g.to)}`; stp[0].disabled = i === 0; stp[1].disabled = i === G.length - 1; try { Pose3D.api?.seek?.(g.from); } catch (e) { console.warn('Sleep3D', e); } };
  G.forEach((x, i) => x.onclick = () => seek(i)); stp.forEach(b => b.onclick = () => seek(at3 + +b.dataset.step)); if (G.length) seek(0);
} };
// Share of the time in each position with snoring.
const bars2 = R => `<div class="sb">${R.map(([l, v]) => `<div><span>${l}</span><i><u style="width:${p0(v || 0)}%"></u></i><b>${v == null ? '–' : p0(v) + '%'}</b></div>`).join('')}</div><p class="sm">Cât din timpul petrecut în fiecare poziție ai sforăit.</p>`;
