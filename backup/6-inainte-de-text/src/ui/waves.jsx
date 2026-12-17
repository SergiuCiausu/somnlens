/* Sound and raw-signal waveforms. Like the other charts, they only draw what the app hands them. */
// Mirrored bars, as in an audio editor. amp: 0..1 for each bar.
export function Sound({ W, h = 60, amp, talk, left = 0, right = 0, label }) {
  const w = W - left - right, k = amp.length, s = w / k, b = Math.max(1, s * .66);
  return <svg width={W} height={h} className="snd" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}><line x1={left} x2={W - right} y1={h / 2} y2={h / 2} stroke="var(--q1)" strokeOpacity=".45" />{amp.map((a, i) => a > .012 ? <rect key={i} x={left + i * s + (s - b) / 2} y={h / 2 - Math.max(.7, a * (h / 2 - 2))} width={b} height={Math.max(1.4, a * (h - 4))} rx={b / 2} fill="var(--q1)" /> : null)}{talk?.map(([a, b], i) => <rect key={'t' + i} x={left + a * w} y={h / 2 - 9} width={Math.max(3, (b - a) * w)} height="18" rx="1.5" fill="var(--q2)" />)}</svg>;
}
// Raw sensor sample: each lane has [name, colour, lowest and highest value per pixel].
export function Raw({ W, lanes, label }) {
  const H = 84, L = W < 520 ? 0 : 92, top = W < 520 ? 20 : 4;
  return <svg width={W} height={lanes.length * H + 22} role="img" aria-label={label}>{lanes.map(({ name, lines }, i) => {
    const all = lines.flatMap(l => l.v.flat()), lo = Math.min(...all), hi = Math.max(...all), y = v => i * H + top + (hi - v) / (hi - lo || 1) * (H - top - 14), w = W - L;
    return <g key={name}><text x="0" y={i * H + (L ? 34 : 13)}>{name}</text><line x1={L} x2={W} y1={(i + 1) * H - 6} y2={(i + 1) * H - 6} className="grid" />{lines.map(l => <path key={l.c} d={l.v.map(([a, b], k) => `${k ? 'L' : 'M'}${(L + k / l.v.length * w).toFixed(1)} ${y(b).toFixed(1)}${a === b ? '' : `V${y(a).toFixed(1)}`}`).join('')} fill="none" stroke={l.c} strokeWidth="1.3" strokeLinejoin="round" />)}</g>;
  })}{[0, 20, 40, 60].map(s => <text key={s} x={L + s / 60 * (W - L)} y={lanes.length * H + 16} textAnchor={s === 0 ? 'start' : s === 60 ? 'end' : 'middle'} className="t3">{s} s</text>)}</svg>;
}
