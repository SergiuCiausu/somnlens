/* Sounds and positions of sleep: a donut, nights as stacked columns, positions as stacked bars and shares as lines.
   Snoring, talking and quiet keep one colour everywhere: --q1, --q2, --q3. The app hands in ready numbers. */
import { useCallback, useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, XAxis, YAxis, useXAxisScale, useYAxisScale } from 'recharts';
import { Over, Reader } from './charts.jsx';

const still = { isAnimationActive: false }, AX = { axisLine: false, tickLine: false }, tick = { className: 't3' };
const KIND = [['snore', 'var(--q1)'], ['talk', 'var(--q2)'], ['quiet', 'var(--q3)'], ['none', 'var(--trk2)']];

// parts: { l, v, c, tip }. A part of a few seconds gets a slice wide enough to see; its text shows the true value.
export function Donut({ W, h = 190, parts, mid, sub, label }) {
  const L = parts.filter(p => p.v > 0), sum = L.reduce((s, p) => s + p.v, 0), data = L.map(p => ({ ...p, d: Math.max(p.v, sum * .02) })), all = data.reduce((s, p) => s + p.d, 0), R = Math.min(h, W) / 2 - 4, live = useRef({}), [on, set] = useState(-1); live.current = { data, all, R, W };
  const bind = useCallback(el => {
    if (!el) return;
    el.onpointermove = e => {
      const { data, all, R, W } = live.current, b = el.getBoundingClientRect(), x = e.clientX - b.left - W / 2, y = e.clientY - b.top - b.height / 2, r = Math.hypot(x, y); if (r > R + 8 || r < R * .5) { set(-1); Tip.hide(); return; }
      let a = ((Math.atan2(x, -y) / Math.PI / 2 + 1) % 1) * all, i = 0; while (i < data.length - 1 && a > data[i].d) a -= data[i++].d; set(i); Tip.show(e.clientX, e.clientY, data[i].tip);
    };
    el.onpointerleave = () => { set(-1); Tip.hide(); }; scrub(el);
  }, []);
  return <div ref={bind} className="dn" role="img" aria-label={label}><PieChart width={W} height={h} accessibilityLayer={false}>
    <Pie data={data} dataKey="d" cx="50%" cy="50%" innerRadius={R * .7} outerRadius={R} startAngle={90} endAngle={-270} cornerRadius={3} paddingAngle={data.length > 1 ? 1.5 : 0} stroke="none" {...still}>{data.map((p, i) => <Cell key={i} fill={p.c} fillOpacity={on < 0 || on === i ? 1 : .45} />)}</Pie>
    <text x={W / 2} y={h / 2 + (sub ? 1 : 6)} textAnchor="middle" className="dm">{mid}</text>{sub && <text x={W / 2} y={h / 2 + 20} textAnchor="middle">{sub}</text>}
  </PieChart></div>;
}

// nights: { s, snore, talk, quiet, none, tip } in hours. An evening without a recording has no numbers and stays an empty place.
export function SoundNights({ W, h = 190, nights, label, pick }) {
  const k = nights.length, data = nights.map((n, i) => ({ i, ...n })), top = Math.max(2, Math.ceil(Math.max(0, ...nights.map(n => (n.snore || 0) + (n.talk || 0) + (n.quiet || 0) + (n.none || 0))) / 2) * 2);
  const seg = ({ x, y, width, height, fill }) => height > 0 ? <rect x={x} y={y} width={width} height={Math.max(1.5, height - 2)} rx="3" fill={fill} /> : null;
  return <BarChart width={W} height={h} data={data} margin={{ top: 8, right: 6, bottom: 0, left: 0 }} barCategoryGap="22%" role="img" aria-label={label} accessibilityLayer={false}>
    <CartesianGrid vertical={false} className="gridc" syncWithTicks /><YAxis domain={[0, top]} ticks={[0, top / 2, top]} tickFormatter={v => v + ' h'} width={34} tick={tick} {...AX} />
    <XAxis dataKey="i" interval={0} height={26} tickMargin={8} tick={({ x, y, payload }) => <text x={x} y={y + 4} textAnchor="middle" className="t3">{nights[payload.value].s}</text>} {...AX} />
    {KIND.map(([key, c]) => <Bar key={key} dataKey={key} stackId="a" fill={c} shape={seg} {...still} />)}
    <Reader at={q => Math.min(k - 1, Math.floor(q * k))} html={i => nights[i].tip} pick={pick} />
  </BarChart>;
}

// One bar per position: its length is the time, its colours are the sounds. rows: { l, snore, talk, quiet, note, tip } in hours.
export function PosSound({ W, rows, label }) {
  const top = Math.max(...rows.map(r => r.snore + r.talk + r.quiet)), H = 46;
  const seg = ({ x, y, width, height, fill }) => width > 0 ? <rect x={x} y={y} width={Math.max(1.5, width - 2)} height={height} rx="4" fill={fill} /> : null;
  return <BarChart layout="vertical" width={W} height={rows.length * H + 4} data={rows} margin={{ top: 2, right: 96, bottom: 2, left: 0 }} role="img" aria-label={label} accessibilityLayer={false}>
    <XAxis type="number" domain={[0, top]} hide /><YAxis type="category" dataKey="l" width={74} interval={0} tick={({ y, payload }) => <text x="0" y={y + 4.5} className="bl">{payload.value}</text>} {...AX} />
    {KIND.slice(0, 3).map(([key, c]) => <Bar key={key} dataKey={key} stackId="a" barSize={22} fill={c} shape={seg} {...still} />)}
    <Notes rows={rows} H={H} /><RowReader rows={rows} H={H} />
  </BarChart>;
}
function Notes({ rows, H }) { const X = useXAxisScale(); return X ? <Over>{rows.map((r, i) => <text key={i} x={X(r.snore + r.talk + r.quiet) + 8} y={2 + (i + .5) * H + 5} className="t1 pn2">{r.note}</text>)}</Over> : null; }
function RowReader({ rows, H }) {
  const bind = el => { if (!el) return; el.onpointermove = e => { const r = el.getBoundingClientRect(); Tip.show(e.clientX, e.clientY, rows[Math.max(0, Math.min(rows.length - 1, Math.floor((e.clientY - r.top) / r.height * rows.length)))].tip); }; el.onpointerleave = () => Tip.hide(); scrub(el); };
  return <Over z={3000}><rect ref={bind} x="0" y="2" width="100%" height={rows.length * H} fill="transparent" /></Over>;
}

// Shares of the time from 0 to 1. lines: [{ k, c, name }], pts: { day, [k] }. A missing value leaves a gap.
export function Share({ W, h = 220, pts, lines, D, ticks, tip, label }) {
  const pc = v => Math.round(v * 100) + '%', near = (_, X, px) => pts.reduce((a, p) => Math.abs(X(p.day) - px) < Math.abs(X(a) - px) ? p.day : a, pts[0].day), by = d => pts.find(p => p.day === d), dots = pts.length < 8;
  return <ComposedChart width={W} height={h} data={pts} margin={{ top: 12, right: 92, bottom: 0, left: 0 }} role="img" aria-label={label} accessibilityLayer={false}>
    <CartesianGrid vertical={false} className="gridc" syncWithTicks /><YAxis domain={[0, 1]} ticks={[0, .5, 1]} tickFormatter={pc} width={42} tick={tick} {...AX} />
    <XAxis dataKey="day" type="number" domain={[0, D]} ticks={ticks.map(t => t[0])} tickFormatter={d => ticks.find(t => t[0] === d)?.[1] ?? ''} interval={0} height={26} tickMargin={8} tick={tick} {...AX} />
    {lines.map(l => <Line key={l.k} dataKey={l.k} type="linear" stroke={l.c} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" dot={dots ? { r: 4, fill: l.c, stroke: '#fff', strokeWidth: 1.5 } : false} activeDot={false} {...still} />)}
    <Ends pts={pts} lines={lines} pc={pc} /><Reader at={near} html={d => tip(by(d))} pad={10} />
  </ComposedChart>;
}
function Ends({ pts, lines, pc }) {
  const X = useXAxisScale(), Y = useYAxisScale(); if (!X || !Y) return null;
  const L = lines.flatMap(l => { const p = pts.findLast(p => p[l.k] != null); return p ? [{ ...l, x: X(p.day), y: Y(p[l.k]), v: p[l.k] }] : []; }); L.sort((a, b) => a.y - b.y).forEach((t, i) => { t.ty = i ? Math.max(t.y, L[i - 1].ty + 34) : t.y; }); const low = Y(0) - 14, over = L.length ? Math.max(0, L[L.length - 1].ty - low) : 0; L.forEach(t => { t.ty -= over; });
  return <Over>{L.map(t => <g key={t.k}><circle cx={t.x} cy={t.y} r="5" fill={t.c} stroke="#fff" strokeWidth="2" /><text x={t.x + 13} y={t.ty + 2} className="t1 b">{pc(t.v)}</text><text x={t.x + 13} y={t.ty + 16}>{t.name}</text></g>)}</Over>;
}
