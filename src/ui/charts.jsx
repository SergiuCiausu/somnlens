/* All charts. Data comes in ready from the app (base.js, pages-nights.js); nothing is calculated here except positions.
   Tip, scrub, clock, f, C1 and S are the app's own helpers, in the same script. */
import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, ReferenceArea, ReferenceDot, ReferenceLine, XAxis, YAxis, useXAxisScale, useYAxisScale, usePlotArea, ZIndexLayer } from 'recharts';

import { Sound } from './waves.jsx';

const still = { isAnimationActive: false }, AX = { axisLine: false, tickLine: false }, T3 = { fontSize: 11.5 };
const tick = { className: 't3' };
// Recharts paints its own lines above plain children, so marks and the reading layer ask for a higher place.
export const Over = ({ z = 1500, children }) => <ZIndexLayer zIndex={z}>{children}</ZIndexLayer>;

// The shared reading layer: follow the mouse or a finger, show one line, the values on it and one tooltip.
export function Reader({ at, html, dots, snap, pick, top = 0, bottom = 0, pad = 0 }) {
  const X = useXAxisScale(), Y = useYAxisScale(), P = usePlotArea(), live = useRef({}), [x, set] = useState(null);
  live.current = { at, html, X, P, snap, pick };
  // Attached through the ref, because Recharts adds this layer after the first render.
  const bind = useCallback(el => {
    if (!el) return;
    el.onpointermove = e => {
      const { at, html, X, P, snap } = live.current, r = el.getBoundingClientRect(), px = P.x - pad + (e.clientX - r.left) / r.width * (P.width + 2 * pad);
      const v = at(Math.max(0, Math.min(1, (px - P.x) / P.width)), p => X(p), px); set(v); Tip.show(e.clientX, e.clientY, html(v));
    };
    el.onpointerleave = () => { set(null); Tip.hide(); }; scrub(el);
    el.onclick = e => { const { at, pick, X, P } = live.current, r = el.getBoundingClientRect(), px = P.x - pad + (e.clientX - r.left) / r.width * (P.width + 2 * pad); if (pick) pick(at(Math.max(0, Math.min(1, (px - P.x) / P.width)), p => X(p), px)); }; if (pick) el.style.cursor = 'pointer';
  }, []);
  if (!P || !X) return null;
  const cx = x == null ? null : X(x);
  return <Over z={3000}>{cx != null && <g pointerEvents="none"><line className="cross" x1={cx} x2={cx} y1={P.y - top} y2={P.y + P.height + bottom} />{Y && dots?.(x).map(([v, c], i) => v == null ? null : <circle key={i} cx={cx} cy={Y(v)} r="5" className={c} stroke="#fff" strokeWidth="2" />)}</g>}<rect ref={bind} className="hit" x={P.x - pad} y={P.y - top} width={P.width + 2 * pad} height={P.height + top + bottom} fill="transparent" /></Over>;
}

/* ---------- several nights: observed and position-adjusted ---------- */
function EndTags({ tags }) {
  const X = useXAxisScale(), Y = useYAxisScale(); if (!X || !Y) return null;
  const L = tags.map(t => ({ ...t, x: X(t.day), y: Y(t.v), ty: Y(t.v) }));
  if (L.length === 2) { const gap = 20 + 15 * Math.max(...L.map(t => t.name.length)), [a, b] = L; if (Math.abs(a.y - b.y) < gap) { const mid = (a.y + b.y) / 2, up = b.y <= a.y ? 1 : -1; b.ty = mid - gap / 2 * up; a.ty = mid + gap / 2 * up; } }
  return <Over>{L.map((t, i) => <g key={i}><circle cx={t.x} cy={t.y} r="10" className={t.c} opacity=".18" /><circle cx={t.x} cy={t.y} r="5" className={t.c} stroke="#fff" strokeWidth="2" /><text x={t.x + 15} y={t.ty + 2} className="t1 b">{f(t.v)}/h</text>{t.name.map((s, j) => <text key={j} x={t.x + 15} y={t.ty + 17 + 14 * j}>{s}</text>)}</g>)}</Over>;
}
export function Trend({ W, pts, hi, D, h = 240, ticks, names, R, label, tip, weakText }) {
  const id = useId(), rows = pts.map(p => ({ ...p, band: p.obs != null && p.adj != null ? [p.obs, p.adj] : null })), weak = pts.filter(p => p.obs == null);
  const last = k => pts.findLast(p => p[k] != null), tags = [['obs', 'd1', names[0]], ['adj', 'd2', names[1]]].flatMap(([k, c, name]) => { const p = last(k); return p ? [{ day: p.day, v: p[k], c, name }] : []; });
  const near = (_, X, px) => pts.reduce((a, p) => Math.abs(X(p.day) - px) < Math.abs(X(a) - px) ? p.day : a, pts[0].day), by = d => pts.find(p => p.day === d), few = pts.length < 8;
  return <ComposedChart width={W} height={h} data={rows} margin={{ top: 14, right: R, bottom: 0, left: 0 }} role="img" aria-label={label} accessibilityLayer={false}>
    <defs><linearGradient id={id + 'g'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--s2)" stopOpacity=".3" /><stop offset="1" stopColor="var(--s1)" stopOpacity=".07" /></linearGradient></defs>
    <CartesianGrid vertical={false} className="gridc" syncWithTicks />
    <XAxis dataKey="day" type="number" domain={[0, D]} ticks={ticks.map(t => t[0])} tickFormatter={d => ticks.find(t => t[0] === d)?.[1] ?? ''} interval={0} height={26} tickMargin={8} tick={tick} {...AX} />
    <YAxis type="number" domain={[0, hi]} ticks={[0, hi / 2, hi]} width={30} tick={tick} {...AX} />
    <Area dataKey="band" type="monotone" stroke="none" fill={`url(#${id}g)`} activeDot={false} {...still} />
    <Links k="obs" pts={pts} color="var(--s1)" />
    <Links k="adj" pts={pts} color="var(--s2)" />
    <Line dataKey="obs" type="monotone" className="l1" stroke="var(--s1)" strokeWidth={2.75} strokeLinecap="round" dot={few ? { r: 4, fill: 'var(--s1)', stroke: '#fff', strokeWidth: 1.5 } : false} activeDot={false} {...still} />
    <Line dataKey="adj" type="monotone" className="l2" stroke="var(--s2)" strokeWidth={2.75} strokeLinecap="round" dot={few ? { r: 4, fill: 'var(--s2)', stroke: '#fff', strokeWidth: 1.5 } : false} activeDot={false} {...still} />
    {weak.map(p => <ReferenceDot key={p.day} x={p.day} y={0} r={4} className="wk" label={weakText && weak.length === 1 ? { value: weakText, position: 'top', className: 't3', offset: 10 } : undefined} />)}
    {pts.filter(p => p.note).map(p => <ReferenceDot key={'n' + p.day} x={p.day} y={0} shape={({ cx, cy }) => <path d={`M${cx} ${cy - 2}l-4 -7h8z`} className="note" />} />)}
    <EndTags tags={tags} />
    <Reader at={near} html={d => tip(by(d))} dots={d => [[by(d).obs, 'd1'], [by(d).adj, 'd2']]} pad={10} />
  </ComposedChart>;
}

// A night without a score leaves a gap. The dotted link only joins its neighbours.
function Links({ k, pts, color }) {
  const X = useXAxisScale(), Y = useYAxisScale(); if (!X || !Y) return null; const L = pts.filter(p => p[k] != null), all = pts.map(p => p.day);
  const d = L.slice(1).map((p, i) => all.indexOf(p.day) - all.indexOf(L[i].day) > 1 ? `M${X(L[i].day)} ${Y(L[i][k])}L${X(p.day)} ${Y(p[k])}` : '').join('');
  return d && <path d={d} className="br" fill="none" stroke={color} strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" />;
}

/* ---------- one night: oxygen, pulse, position, snoring on the same clock ---------- */
export function Lanes({ W, rows, from, to, olo, hlo, hhi, oticks, hticks, xticks, events, gaps, pos, snore, talk, label, tip, few }) {
  const id = useId(), m = W < 520, L = m ? 34 : 84, box = useRef(null), x = { dataKey: 's', type: 'number', domain: [from, to], allowDataOverflow: true, hide: true }, mg = { top: 6, right: 12, bottom: 2, left: 0 }, w = W - L - 12, px = s => (s - from) / (to - from) * w;
  const [cut, setCut] = useState(null), hit = useRef(null), live = useRef(null); live.current = { from, to, tip };
  useLayoutEffect(() => {
    const el = hit.current; el.onpointermove = e => { const { from, to, tip } = live.current, r = el.getBoundingClientRect(), q = Math.max(0, Math.min(.9999, (e.clientX - r.left) / r.width)), s = Math.floor(from + q * (to - from)); setCut(q); Tip.show(e.clientX, e.clientY, tip(s)); };
    el.onpointerleave = () => { setCut(null); Tip.hide(); }; scrub(el);
  }, []);
  const bad = (a, b, i, text) => <ReferenceArea key={'g' + i} x1={a} x2={b} fill={`url(#${id}h)`} fillOpacity={1} stroke="none" label={text && px(b) - px(a) > 90 ? { value: 'contact slab', className: 't1', position: 'center' } : undefined} />;
  const hatch = <defs><pattern id={id + 'h'} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="6" fill="var(--k2)" opacity=".4" /></pattern><linearGradient id={id + 'o'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--s1)" stopOpacity="0" /><stop offset="1" stopColor="var(--s1)" stopOpacity=".16" /></linearGradient></defs>;
  const G = gaps.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).filter(g => g[1] > g[0]), yx = { type: 'number', width: L, allowDataOverflow: true, interval: 0, tick, ...AX };
  const lane = (name, unit, chart) => <div className="lane"><span className="ln">{name}{unit && <small>{unit}</small>}</span>{chart}</div>;
  return <div className={'lanes' + (m ? ' m' : '')} ref={box} role="img" aria-label={label}>
    {lane('SpO₂', '%', <ComposedChart width={W} height={136} data={rows} margin={mg} accessibilityLayer={false}>{hatch}
      <CartesianGrid vertical={false} className="gridc" syncWithTicks /><XAxis {...x} /><YAxis {...yx} domain={[olo, 99]} ticks={oticks} />
      {olo < 90 && <ReferenceArea y1={olo} y2={90} fill="var(--s2)" fillOpacity={.08} stroke="none" label={{ value: 'sub 90%', position: 'insideBottomRight', className: 't3', offset: 4 }} />}{olo < 90 && <ReferenceLine y={90} stroke="var(--s2)" strokeOpacity={.45} strokeDasharray="3 4" />}
      {G.map((g, i) => bad(...g, i, true))}
      <Line dataKey="o" className="l1" type="linear" stroke="var(--s1)" strokeWidth={to - from < 2000 ? 2.5 : 1.75} strokeLinejoin="round" dot={false} activeDot={false} {...still} />
      <Drops events={events} r={to - from < 2000 ? 5.5 : few ? 4 : 3} />
    </ComposedChart>)}
    {lane('Puls', 'bpm', <ComposedChart width={W} height={88} data={rows} margin={mg} accessibilityLayer={false}>
      <CartesianGrid vertical={false} className="gridc" syncWithTicks /><XAxis {...x} /><YAxis {...yx} domain={[hlo, hhi]} ticks={hticks} />{G.map((g, i) => bad(...g, i))}
      <Line dataKey="h" className="l2" type="linear" stroke="var(--s2)" strokeWidth={to - from < 2000 ? 2.25 : 1.6} strokeLinejoin="round" dot={false} activeDot={false} {...still} />
    </ComposedChart>)}
    {lane('Poziție', '', <div className="pos" style={{ marginLeft: L, width: w }}>{pos.map((g, i) => { const a = px(Math.max(g.from, from)), b = px(Math.min(g.to, to)); return <i key={i} className={g.c} style={{ left: a, width: Math.max(1, b - a - 2) }}>{b - a > g.p.length * 7 + 14 ? g.p : ''}</i>; })}</div>)}
    {snore && lane('Sunet', '', <Sound W={W} amp={snore} talk={talk} left={L} right={12} />)}
    <div className="lx" style={{ marginLeft: L, width: w }}>{xticks.map(([s, t]) => <span key={s} style={{ left: px(s) }}>{t}</span>)}</div>
    <div className="hit" ref={hit} style={{ left: L, width: w }}>{cut != null && <b style={{ left: cut * 100 + '%' }} />}</div>
  </div>;
}
function Drops({ events, r }) { const X = useXAxisScale(), Y = useYAxisScale(); return X && Y ? <Over>{events.map((e, i) => <circle key={i} cx={X(e.at)} cy={Y(e.min)} r={r} className="ev" />)}</Over> : null; }

/* ---------- the night in front of the mountains: oxygen on a dark ground, with the sleeping position under it ---------- */
const INK = '#cdc9f5';
export function Ridge({ W, H, v, lo, hi, grid, deep, ticks, pos, label, tip }) {
  const id = useId(), m = W < 600, L = m ? 40 : 66, R = m ? 14 : 28, k = v.length, low = 78, rows = v.map((x, i) => ({ i: (i + .5) / k, v: x }));
  const top = 30, ph = H - top - low, y = q => top + (hi - q) / (hi - lo) * ph, at = q => Math.max(0, Math.min(1, (y(q) - y(hi)) / (y(lo) - y(hi))));
  const C = [[96, '#8fd3ff'], [93, '#b3a1ff'], [90, '#ff8fc0'], [87, '#ff5c86']], line = (w, o) => <Area key={w} dataKey="v" type="monotone" fill="none" stroke={`url(#${id}r)`} strokeWidth={w} strokeOpacity={o} strokeLinejoin="round" strokeLinecap="round" activeDot={false} {...still} />;
  return <ComposedChart width={W} height={H} data={rows} margin={{ top, right: R, bottom: low, left: L }} role="img" aria-label={label} accessibilityLayer={false}>
    <defs>
      <linearGradient id={id + 'r'} gradientUnits="userSpaceOnUse" x1="0" y1={y(hi)} x2="0" y2={y(lo)}>{C.map(([q, c]) => <stop key={q} offset={at(q)} stopColor={c} />)}</linearGradient>
      <linearGradient id={id + 'f'} gradientUnits="userSpaceOnUse" x1="0" y1={y(hi)} x2="0" y2={y(lo)}><stop offset="0" stopColor="#7fb4ff" stopOpacity=".42" /><stop offset=".5" stopColor="#9a6cf0" stopOpacity=".26" /><stop offset="1" stopColor="#9a6cf0" stopOpacity="0" /></linearGradient>
    </defs>
    <XAxis dataKey="i" type="number" domain={[0, 1]} allowDataOverflow hide /><YAxis type="number" domain={[lo, hi]} allowDataOverflow hide />
    <RidgeGrid grid={grid} L={L} x1={W - R} />
    <Area dataKey="v" type="monotone" fill={`url(#${id}f)`} fillOpacity={1} stroke="none" baseValue={lo} activeDot={false} {...still} />
    {line(m ? 6 : 10, .1)}{line(m ? 4 : 6, .16)}{line(m ? 1.6 : 2.25, 1)}
    <RidgeMarks {...{ deep, ticks, pos, H, W, low }} />
    <Reader at={q => (Math.min(k - 1, Math.floor(q * k)) + .5) / k} html={x => tip(Math.floor(x * k))} dots={x => [[v[Math.floor(x * k)], 'd1']]} top={10} bottom={34} />
    {deep?.go && <RidgeOpen deep={deep} />}
  </ComposedChart>;
}
function RidgeGrid({ grid, L, x1 }) {
  const Y = useYAxisScale(); if (!Y) return null;
  return <g>{grid.map(q => <g key={q}><line x1={L} x2={x1} y1={Y(q)} y2={Y(q)} stroke={q === 90 ? '#ff9dbd' : '#fff'} strokeOpacity={q === 90 ? .6 : .16} strokeDasharray={q === 90 ? '3 5' : undefined} /><text x={L - 9} y={Y(q) + 4} textAnchor="end" style={{ fill: q === 90 ? '#ffb3cb' : INK }}>{q}%</text></g>)}</g>;
}
const pill = (d, X, Y) => { const x = X(d.i), lw = d.text.length * 7.4 + 22; return { x, y: Y(d.v), lw, lx: Math.max(X(0), Math.min(X(1) - lw, x - lw / 2)) }; };
// Pressing the lowest point opens that moment. It lies above the reading layer. Keyboard users have the button in the card's head.
function RidgeOpen({ deep }) {
  const X = useXAxisScale(), Y = useYAxisScale(); if (!X || !Y) return null; const { y, lw, lx } = pill(deep, X, Y);
  return <Over z={3500}><rect data-low="" x={lx - 4} y={y - 4} width={lw + 8} height="48" fill="transparent" style={{ cursor: 'pointer' }} onClick={deep.go} /></Over>;
}
function RidgeMarks({ deep, ticks, pos, H, W, low }) {
  const X = useXAxisScale(), Y = useYAxisScale(); if (!X || !Y) return null;
  const { x, y, lw, lx } = deep ? pill(deep, X, Y) : {}, sy = H - low + 10;
  return <Over>
    {deep && <><circle cx={x} cy={y} r="13" fill="#ff5c86" opacity=".28" /><circle cx={x} cy={y} r="5.5" fill="#ff5c86" stroke="#fff" strokeWidth="2.25" /><rect x={lx} y={y + 15} width={lw} height="25" rx="12.5" fill="#fff" /><text x={lx + lw / 2} y={y + 32} textAnchor="middle" style={{ fill: '#1d1b4f', fontWeight: 600, fontSize: 13 }}>{deep.text}</text></>}
    {pos.map(([a, b, p], i) => <rect key={i} x={X(a)} y={sy} width={Math.max(1, X(b) - X(a) - 2)} height="8" rx="4" fill={p === 'spate' ? '#ff7fa8' : p === 'necunoscut' ? '#fff' : '#8f9bf5'} fillOpacity={p === 'spate' ? 1 : p === 'necunoscut' ? .14 : .42} />)}
    {ticks.map(([p, t]) => <text key={p} x={X(p)} y={sy + 27} textAnchor="middle" style={{ fill: INK }}>{t}</text>)}
    <g><rect x={X(0)} y={H - 22} width="14" height="6" rx="3" fill="#ff7fa8" /><text x={X(0) + 21} y={H - 15} style={{ fill: INK }}>pe spate</text><rect x={X(0) + 88} y={H - 22} width="14" height="6" rx="3" fill="#8f9bf5" fillOpacity=".6" /><text x={X(0) + 109} y={H - 15} style={{ fill: INK }}>pe o parte</text></g>
  </Over>;
}

/* ---------- rates: one bar per night, grouped by position. A row is [label, value, s1|s2, change, measured] ---------- */
export function Bars({ W, rows, max }) {
  const id = useId(), G = []; rows.forEach(([l, v, c, n, mark]) => { const it = { v, c, n, mark }; if (l || !G.length) G.push({ l, items: [it] }); else G[G.length - 1].items.push(it); });
  const two = G.some(g => g.items.length > 1), data = G.map(g => ({ l: g.l, a: g.items[0].v || 0, b: g.items[1]?.v || 0, A: g.items[0], B: g.items[1] })), band = two ? 58 : 34, R = rows.some(r => r[3]) ? 98 : 52, top = max || Math.max(8, ...rows.map(r => r[1] || 0)) * 1.04;
  const end = k => ({ x, y, width, height, index }) => { const it = data[index]?.[k]; return it ? <text x={x + width + 9} y={y + height / 2 + 5.5} className="t1 bv">{f(it.v)}<tspan className="bu">/h</tspan>{it.n && <tspan dx="7" className={'bd' + (it.n[0] === '+' ? ' up' : '')}>{it.n}</tspan>}</text> : null; };
  const shape = k => ({ x, y, width, height, index, background }) => { const it = data[index]?.[k]; if (!it) return null; const full = background?.width || 0, mx = it.mark == null ? null : x + it.mark / top * full; return <g><rect x={x} y={y} width={Math.max(2, width)} height={height} rx="5" fill={`url(#${id}${it.c})`} />{mx != null && <line x1={mx} x2={mx} y1={y - 3} y2={y + height + 3} className="mk" />}</g>; };
  return <BarChart layout="vertical" width={W} height={G.length * band + 4} data={data} margin={{ top: 2, right: R, bottom: 2, left: 0 }} barGap={3} barCategoryGap={two ? 10 : 6} role="img" aria-label={G.map(g => `${g.l}: ${g.items.map(i => `${f(i.v)} pe oră${i.n ? `, ${i.n}` : ''}`).join(' și ')}`).join('. ')} accessibilityLayer={false}>
    <defs>{[['s1', '--s1'], ['s2', '--s2']].map(([c, v]) => <linearGradient key={c} id={id + c} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={`var(${v})`} stopOpacity=".62" /><stop offset="1" stopColor={`var(${v})`} /></linearGradient>)}</defs>
    <XAxis type="number" domain={[0, top]} allowDataOverflow hide /><YAxis type="category" dataKey="l" width={62} interval={0} tick={({ y, payload }) => <text x="0" y={y + 4.5} className="bl">{payload.value}</text>} {...AX} />
    <Bar dataKey="a" barSize={two ? 20 : 20} shape={shape('A')} {...still}><LabelList content={end('A')} /></Bar>{two && <Bar dataKey="b" barSize={20} shape={shape('B')} {...still}><LabelList content={end('B')} /></Bar>}
  </BarChart>;
}

/* ---------- time on the back, one bar per night ---------- */
export function Nights({ W, h = 190, nights }) {
  const id = useId(), top = Math.min(1, Math.ceil(Math.max(.2, ...nights.map(n => n.v || 0)) * 5) / 5), k = nights.length - 1, data = nights.map((n, i) => ({ i, v: n.v ?? 0 })), pc = v => Math.round(v * 100) + '%';
  const first = { x: 'start', last: 'end' }, lab = ({ x, y, width, index }) => (index === 0 || index === k) && nights[index].v != null ? <text x={x + width / 2} y={y - 7} textAnchor="middle" className="t1 b">{pc(nights[index].v)}</text> : null;
  return <BarChart width={W} height={h} data={data} margin={{ top: 22, right: 14, bottom: 0, left: 0 }} barCategoryGap={k > 20 ? '14%' : '22%'} role="img" aria-label={`Timp pe spate: ${nights.map(n => `${n.s} ${n.v == null ? 'necunoscut' : pc(n.v)}`).join(', ')}`} accessibilityLayer={false}>
    <defs><linearGradient id={id + 'n'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a55d0" /><stop offset="1" stopColor="#8a55d0" stopOpacity=".5" /></linearGradient></defs>
    <CartesianGrid vertical={false} className="gridc" syncWithTicks /><YAxis domain={[0, top]} ticks={[0, top / 2, top]} tickFormatter={pc} width={42} tick={tick} {...AX} /><XAxis dataKey="i" interval={0} height={26} tickMargin={8} tick={({ x, y, payload }) => payload.value === 0 || payload.value === k ? <text x={x} y={y + 4} textAnchor="middle" className="t3">{nights[payload.value].s}</text> : null} {...AX} />
    <Bar dataKey="v" radius={[5, 5, 2, 2]} fill={`url(#${id}n)`} minPointSize={3} {...still}>{nights.map((n, i) => <Cell key={i} fill={n.v == null ? 'var(--trk2)' : `url(#${id}n)`} />)}<LabelList content={lab} /></Bar>
    <Reader at={q => Math.min(k, Math.floor(q * (k + 1)))} html={i => `<b>${nights[i].d}</b><br>${nights[i].v == null ? 'Poziție necunoscută' : `Pe spate ${pc(nights[i].v)}`}`} />
  </BarChart>;
}
