/* The landing's story: one Remotion composition, always paused. The page's scroll position picks the frame.
   0-170 the average falls; 200-360 so does time on the back; 400-580 at the same position the rate rises. */
import { useRef, useImperativeHandle, useLayoutEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Player } from '@remotion/player';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { area, curveMonotoneX, line } from 'd3-shape';

const FPS = 60, LEN = 600, clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }, soft = Easing.bezier(.45, 0, .25, 1), out = Easing.bezier(.23, 1, .32, 1);
export const STEPS = [[0, 190], [190, 390], [390, 599]];

export function Story({ pts, hi, first, last, t }) {
  const F = useCurrentFrame(), { width: W, height: H } = useVideoConfig(), m = W < 520, L = m ? 30 : 40, R = m ? 92 : 128, T = m ? 18 : 30, N = pts[pts.length - 1].day;
  const on = (a, b, e = soft) => interpolate(F, [a, b], [0, 1], { ...clamp, easing: e });
  const draw = on(6, 165), split = interpolate(F, [195, 250, 395, 455], [0, .4, .4, .2], { ...clamp, easing: soft }), peel = on(425, 570), dim = interpolate(F, [195, 250, 395, 440], [1, .4, .4, 1], clamp);
  const foot = H - 30, y1 = foot - (foot - T) * split - (split ? 26 * Math.min(1, split / .2) : 0), bw = (W - L - R) / (N + 1), X = d => L + bw * (d + .5), Y = v => y1 - v / hi * (y1 - T);
  const q = d => soft(Math.max(0, Math.min(1, peel * 1.5 - d / N * .5))), obs = pts.filter(p => p.obs != null), both = pts.filter(p => p.adj != null), rise = p => p.obs + (p.adj - p.obs) * q(p.day);
  // Nights without a score stay a gap: the line is drawn in runs, with a dotted link between them.
  const runs = k => { const o = [[]]; pts.forEach(p => p[k] == null ? o[o.length - 1].length && o.push([]) : o[o.length - 1].push(p)); return o.filter(r => r.length); }, path = v => line().x(p => X(p.day)).y(p => Y(v(p))).curve(curveMonotoneX);
  const link = (L, v) => L.slice(1).map((p, i) => p.day - L[i].day > 1 ? `M${X(L[i].day)} ${Y(v(L[i]))}L${X(p.day)} ${Y(v(p))}` : '').join('');
  const tip = draw * N, at = obs.findLast(p => p.day <= tip + .001) || obs[0], nx = obs.find(p => p.day > tip) || at, mix = nx === at || nx.day - at.day > 1 ? 0 : (tip - at.day) / (nx.day - at.day), tv = at.obs + (nx.obs - at.obs) * mix, tx = X(at.day + (nx.day - at.day) * mix);
  const z = both[both.length - 1], zv = rise(z), bars = foot - 4, bh = Math.max(0, (foot - T) * split - 10), mx = Math.max(...pts.map(p => p.share || 0)), num = v => f(Math.round(v * 10) / 10), gap = m ? 34 : 40;
  const oy = Y(tv), zy = Math.min(Y(zv), oy - gap * peel), big = { font: `500 ${m ? 24 : 34}px var(--display)`, letterSpacing: '-.05em' };
  const ref = (p, v, c, s) => <g opacity={s}><circle cx={X(p.day)} cy={Y(v)} r={m ? 5 : 6.5} fill={c} stroke="#fff" strokeWidth="2.5" /></g>;
  return <svg width={W} height={H} style={{ display: 'block' }}>
    <defs><clipPath id="stc"><rect x="0" y="-20" width={tx} height={H + 40} /></clipPath><linearGradient id="stg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--s2)" stopOpacity=".34" /><stop offset="1" stopColor="var(--s1)" stopOpacity=".06" /></linearGradient><linearGradient id="stb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a55d0" /><stop offset="1" stopColor="#8a55d0" stopOpacity=".5" /></linearGradient></defs>
    {[0, hi / 2, hi].map(v => <g key={v}><line x1={L} x2={W - R + 6} y1={Y(v)} y2={Y(v)} className="grid" /><text x={L - 9} y={Y(v) + 4} textAnchor="end" className="t3">{v}</text></g>)}
    {peel > 0 && runs('adj').map((r, i) => <path key={i} d={area().x(p => X(p.day)).y0(p => Y(p.obs)).y1(p => Y(rise(p))).curve(curveMonotoneX)(r)} fill="url(#stg)" />)}
    <g opacity={dim} clipPath="url(#stc)"><path d={link(obs, p => p.obs)} fill="none" stroke="var(--s1)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />{runs('obs').map((r, i) => <path key={i} d={path(p => p.obs)(r)} fill="none" stroke="var(--s1)" strokeWidth={m ? 3 : 4} strokeLinecap="round" />)}</g>
    {peel > 0 && <g opacity={Math.min(1, peel * 8)}><path d={link(both, rise)} fill="none" stroke="var(--s2)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" />{runs('adj').map((r, i) => <path key={i} d={path(rise)(r)} fill="none" stroke="var(--s2)" strokeWidth={m ? 3 : 4} strokeLinecap="round" />)}</g>}
    <g opacity={dim}>{ref(obs[0], obs[0].obs, 'var(--s1)', 1)}<circle cx={tx} cy={Y(tv)} r={m ? 5 : 6.5} fill="var(--s1)" stroke="#fff" strokeWidth="2.5" /><text x={tx + 14} y={oy + (m ? 7 : 9) + (peel ? 4 : 0)} style={{ ...big, fill: 'var(--k1)' }}>{num(tv)}</text><text x={tx + 14} y={oy + (m ? 24 : 30) + (peel ? 4 : 0)} opacity={on(150, 185)}>{t.obs}</text></g>
    {peel > 0 && <g opacity={Math.min(1, peel * 5)}>{ref(z, zv, 'var(--s2)', 1)}<text x={X(z.day) + 14} y={zy + (m ? 5 : 7)} style={{ ...big, fill: 'var(--hot)' }}>{num(zv)}</text>{t.adj.map((s, i) => <text key={i} x={X(z.day) + 14} y={zy + (m ? 22 : 28) + i * 15}>{s}</text>)}</g>}
    {split > 0 && pts.map((p, i) => { const g = interpolate(F, [222 + i * 5, 285 + i * 5], [0, 1], { ...clamp, easing: out }), ht = (p.share || 0) / mx * (bh - 20) * g; return p.share == null ? null : <rect key={i} x={X(p.day) - bw * .34} y={bars - ht} width={bw * .68} height={ht} rx={Math.min(5, bw * .2)} fill="url(#stb)" opacity={interpolate(F, [395, 440], [1, .45], clamp)} />; })}
    {split > 0 && [pts[0], pts[pts.length - 1]].map((p, i) => <text key={i} x={X(p.day)} y={bars - p.share / mx * (bh - 20) * on(222 + i * 65, 285 + i * 65, out) - 8} textAnchor="middle" className="t1 b" opacity={on(250 + i * 60, 290 + i * 60)}>{Math.round(p.share * 100)}%</text>)}
    {split > 0 && <text x={X(N) + bw * .5 + 12} y={bars - 18} opacity={on(230, 270)}>{t.back.map((s, i) => <tspan key={i} x={X(N) + bw * .5 + 12} dy={i ? 15 : 0}>{s}</tspan>)}</text>}
    <text x={X(0)} y={H - 8} textAnchor={m ? 'start' : 'middle'} className="t3" dx={m ? -bw / 2 : 0}>{first}</text><text x={X(N)} y={H - 8} textAnchor="middle" className="t3">{last}</text>
  </svg>;
}

function Stage({ el, api, ...p }) {
  const size = () => [el.clientWidth, el.clientHeight], [[w, h], set] = useState(size), ref = useRef(null);
  useImperativeHandle(api, () => ({ seek: x => ref.current?.seekTo(x) }), []);
  useLayoutEffect(() => { const ro = new ResizeObserver(() => { const n = size(); if (n[0] && n[1]) set(n); }); ro.observe(el); return () => ro.disconnect(); }, []);
  return w && h ? <Player ref={ref} component={Story} inputProps={p} durationInFrames={LEN} fps={FPS} compositionWidth={w} compositionHeight={h} style={{ width: w, height: h }} controls={false} clickToPlay={false} doubleClickToFullscreen={false} spaceKeyToPlayOrPause={false} acknowledgeRemotionLicense logLevel="error" /> : null;
}

/* Each text step owns a stretch of the animation. It advances while the step travels through the middle of the screen,
   then rests, so the finished picture stays on screen while the text is read. */
export function story(el, steps, props, still) {
  const api = { current: null }; flushSync(() => createRoot(el).render(<Stage el={el} api={api} {...props} />));
  let now = -1, to = 0, raf = 0, prev = 0, shown = -1;
  const target = () => {
    const H = innerHeight, top = matchMedia('(min-width:900px)').matches ? 0 : el.getBoundingClientRect().bottom, room = H - top; let fr = 0, cur = 0;
    steps.forEach((s, i) => { const r = s.getBoundingClientRect(), y = r.top + r.height / 2, p = Math.max(0, Math.min(1, (top + room * .97 - y) / (room * .5))); if (p > 0) { fr = STEPS[i][0] + (STEPS[i][1] - STEPS[i][0]) * (still ? 1 : p); if (p > .3) cur = i; } });
    steps.forEach((s, i) => s.classList.toggle('on', i === cur)); return fr;
  };
  const put = () => { const x = Math.round(now); if (x !== shown) { shown = x; api.current?.seek(x); } };
  // A wheel moves in steps, so the frame eases towards the scroll position instead of jumping.
  const run = t => { const dt = Math.max(1, Math.min(400, t - prev)); prev = t; now += (to - now) * (1 - Math.exp(-dt / 70)); if (Math.abs(to - now) < .5) now = to; put(); raf = now === to ? 0 : requestAnimationFrame(run); };
  const go = () => { if (!el.clientWidth) return; to = target(); if (still || now < 0) { now = to; put(); } else if (!raf) { prev = performance.now(); raf = requestAnimationFrame(run); } };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); new ResizeObserver(go).observe(el); go();
  return { get frame() { return shown; } };
}
