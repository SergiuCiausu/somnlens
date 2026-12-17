/* Synthetic demo nights + the real detection rule from the plan:
   a drop is >=3% below the median of the last 2 min, for >=10 s. 1 sample = 1 s. */
const SL = (() => {
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const smooth = (r, n, step) => { const k = [...Array(Math.ceil(n / step) + 2)].map(() => r() * 2 - 1); return i => { const x = i / step, a = x | 0, f = x - a, s = f * f * (3 - 2 * f); return k[a] * (1 - s) + k[a + 1] * s; }; };

  function detect(spo2) {
    const out = [], n = spo2.length; let base = spo2[0], start = -1, refBase = 0;
    for (let i = 0; i < n; i++) {
      if (i % 5 === 0) { const w = Array.from(spo2.slice(Math.max(0, i - 120), i + 1)).sort((a, b) => a - b); base = w[w.length >> 1]; }
      if (start < 0) { if (spo2[i] <= base - 3) { start = i; refBase = base; } }
      else if (spo2[i] > refBase - 3) {
        if (i - start >= 10) { let m = 101, at = start; for (let j = start; j < i; j++) if (spo2[j] < m) { m = spo2[j]; at = j; } out.push({ start, end: i, at, dur: i - start, min: m, depth: refBase - m }); }
        start = -1;
      }
    }
    return out;
  }

  function night({ seed, date, label, startMin, segs }) {
    const r = rng(seed), n = Math.round(segs.reduce((s, g) => s + g.h, 0) * 3600);
    const spo2 = new Float32Array(n), hr = new Float32Array(n), snore = new Float32Array(n), pos = [];
    const a = smooth(r, n, 900), b = smooth(r, n, 35), c = smooth(r, n, 600), d = smooth(r, n, 22), e = smooth(r, n, 240);
    let t0 = 0; const planned = [];
    for (const g of segs) {
      const len = g.h * 3600; pos.push({ p: g.p, from: t0, to: t0 + len });
      for (let k = 0; k < g.n; k++) planned.push({ at: t0 + (k + .3 + r() * .4) * len / g.n, depth: 4.6 + r() * (g.p === 'spate' ? 5.5 : 2.6), w: 24 + r() * 18 });
      t0 += len;
    }
    for (let i = 0; i < n; i++) {
      const back = pos.find(s => i < s.to).p === 'spate';
      spo2[i] = 96 + a(i) * .5 + b(i) * .3; hr[i] = 58 + c(i) * 4 + d(i) * 1.6;
      snore[i] = Math.max(.03, (back ? .42 : .17) + e(i) * .2 + d(i) * .08);
    }
    for (const v of planned) {
      const s = v.at | 0, w = v.w | 0;
      for (let k = -w; k < 70; k++) {
        const i = s + k; if (i < 0 || i >= n) continue;
        const q = k < 0 ? 1 + k / w : k < 16 ? 1 - k / 16 * .75 : Math.max(0, .25 * (1 - (k - 16) / 14));
        spo2[i] -= v.depth * q * q * (3 - 2 * q);
        if (k > 2 && k < 45) hr[i] += 13 * Math.exp(-(((k - 14) / 11) ** 2));
        if (k < 0) snore[i] *= .15; else if (k < 14) snore[i] = Math.min(1, snore[i] + .5 * (1 - k / 14));
      }
    }
    const events = detect(spo2).map((v, i) => {
      const p = pos.find(s => v.at < s.to).p, pre = hr[Math.max(0, v.start - 10)]; let pk = 0;
      for (let j = v.at; j < Math.min(n, v.at + 40); j++) pk = Math.max(pk, hr[j]);
      return { ...v, i, p, rise: Math.max(0, pk - pre) };
    });
    const hours = { spate: 0, lateral: 0 }, cnt = { spate: 0, lateral: 0 };
    pos.forEach(s => hours[s.p === 'spate' ? 'spate' : 'lateral'] += (s.to - s.from) / 3600);
    events.forEach(v => cnt[v.p === 'spate' ? 'spate' : 'lateral']++);
    const H = n / 3600, rate = { spate: cnt.spate / hours.spate, lateral: cnt.lateral / hours.lateral };
    let low = 0, min = 101, hs = 0; for (let i = 0; i < n; i++) { if (spo2[i] < 90) low++; if (spo2[i] < min) min = spo2[i]; hs += hr[i]; }
    return { date, label, startMin, n, spo2, hr, snore, pos, events, hours, cnt, rate, H, odi: events.length / H, share: hours.spate / H, low: low / 60, min, hrAvg: hs / n };
  }

  const A = night({ seed: 11, date: '2 decembrie', label: '2 dec.', startMin: 23 * 60 + 25, segs: [{ p: 'stânga', h: .5, n: 2 }, { p: 'spate', h: 2, n: 24 }, { p: 'dreapta', h: .75, n: 2 }, { p: 'spate', h: 1.25, n: 15 }, { p: 'stânga', h: .75, n: 2 }, { p: 'spate', h: .75, n: 9 }] });
  const B = night({ seed: 29, date: '15 decembrie', label: '15 dec.', startMin: 23 * 60 + 40, segs: [{ p: 'stânga', h: 1.5, n: 6 }, { p: 'spate', h: .5, n: 8 }, { p: 'dreapta', h: 2, n: 9 }, { p: 'spate', h: .5, n: 7 }, { p: 'stânga', h: 1.5, n: 6 }] });
  const adj = (nt, share) => nt.rate.spate * share + nt.rate.lateral * (1 - share);

  // 14 nights: rates creep up while time on the back falls. Ends match nights A and B.
  const sh = [.667, .64, .68, .6, .57, .6, .5, .46, .49, .4, .33, .3, .22, .167], jb = [0, .4, -.3, .3, .5, -.2, .4, -.3, .5, .1, -.4, .3, .2, 0], js = [0, -.1, .2, 0, .1, -.1, .1, .2, -.1, 0, .1, -.1, .1, 0];
  const trend = sh.map((s, i) => { const f = i / 13, back = 12 + 3 * f + jb[i], side = 3 + 1.2 * f + js[i]; return { day: i + 2, share: s, back, side, obs: back * s + side * (1 - s), adj: back * 2 / 3 + side / 3 }; });
  const clock = (nt, s) => { const m = nt.startMin + Math.floor(s / 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  const f = (x, d = 1) => x.toFixed(d).replace('.', ',').replace(/,0+$/, '');
  return { A, B, adj, trend, clock, f, detect, night, REF: 2 / 3 };
})();
if (typeof module !== 'undefined') module.exports = SL;
