/* The trailer: scene order, timing and scenes. The figures come from data.json, which capture.py reads from the app. */
import { AbsoluteFill, Easing, Freeze, Img, OffthreadVideo, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Story } from '../ui/story.jsx';
import D from './data.json';
import './trailer.css';

globalThis.f = v => String(v).replace('.', ',');   // story.jsx uses the app's own number format
const T = D.text, s = x => Math.round(x * 60), clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }, out = Easing.bezier(.23, 1, .32, 1), io = Easing.bezier(.6, 0, .2, 1);
const fonts = delayRender('fonts'); Promise.all([['Zalando Sans', 'ZalandoSans'], ['Zalando Sans Expanded', 'ZalandoSansExpanded']].map(([n, x]) => new FontFace(n, `url(${staticFile(x + '.woff')})`, { weight: '300 700' }).load().then(F => document.fonts.add(F)))).then(() => continueRender(fonts));

/* [component, length] in seconds. Scenes overlap by FADE. Night and Average, the earlier 23-second opening, can be put back here. */
const WATCH = false;   // true once public/ceas.mp4, the recording of the watch app, exists
const FADE = .4, ORDER = [['Alarm', 7], ['Journal', 7], ['Positions', 5], ['Explain', 6], ...(WATCH ? [['Watch', 6.5]] : []), ['End', 4]];
const SCENES = ORDER.map(([n, l], i) => [n, ORDER.slice(0, i).reduce((a, x) => a + x[1], 0), l]);
export const LEN = s(ORDER.reduce((a, x) => a + x[1], 0));

const tw = (F, a, b, from = 0, to = 1, easing = out) => interpolate(F, [s(a), s(b)], [from, to], { ...clamp, easing });
/** Text and pictures arrive the same way everywhere: a short fade and a small move up. */
function Up({ at = 0, off, y = 34, children, style, className }) {
  const F = useCurrentFrame(), a = tw(F, at, at + .7), z = off == null ? 0 : tw(F, off, off + .3);
  return <div className={className} style={{ opacity: a * (1 - z), transform: `translateY(${(1 - a) * y - z * 14}px)`, ...style }}>{children}</div>;
}
const Sim = () => <div className="sim">Date simulate</div>;
const Sky = ({ move = 1 }) => <Img src={staticFile('cer.png')} style={{ position: 'absolute', width: 1920, height: 1080, transform: `scale(${move})`, transformOrigin: '50% 100%' }} />;
const Figure = ({ frame, style }) => <Img src={staticFile(`figura/${String(Math.max(0, Math.min(329, Math.round(frame)))).padStart(3, '0')}.webp`)} style={{ position: 'absolute', ...style }} />;

function Night() {
  const F = useCurrentFrame(), z = interpolate(F, [0, s(5.4)], [1, 1.07], clamp);
  return <AbsoluteFill><Sky move={1 + (z - 1) * .5} /><Figure frame={F} style={{ width: 1600, left: 160, top: 235, transform: `scale(${z})` }} /><Up at={.3} className="h1 mid" style={{ position: 'absolute', top: 96, width: 1920 }}>Noaptea, nu vezi cum respiri.</Up></AbsoluteFill>;
}

/* The app's own story animation (600 frames), retimed: the average falls, the bars shrink, the red line rises, then it rests. */
function Average() {
  const F = useCurrentFrame(), k = interpolate(F, [s(.5), s(4), s(6.2), s(9.2), s(11.2), s(14.8)], [0, 188, 195, 385, 395, 590], clamp);
  const line = (at, off, n, a, hot) => <Up at={at} off={off} className="say" style={{ position: 'absolute', left: 96, top: 62 }}><b className={hot ? 'hot' : ''}>{n[0]}<i>→</i>{n[1]}</b><span>{a}</span></Up>;
  return <AbsoluteFill>
    {line(.2, 5.9, [T.o0, T.o1], <>scăderi pe oră.<br />Pare mai bine.</>)}
    {line(6.2, 10.9, [T.s0, T.s1], <>timp pe spate.<br />Dar a stat mai puțin așa.</>)}
    {line(11.2, null, [T.a0, T.a1], <>scăderi pe oră.<br />La aceeași poziție, e mai rău.</>, true)}
    <Up at={.1} className="card" style={{ position: 'absolute', left: 72, top: 286, width: 1776, height: 712 }}>
      <div style={{ transform: 'scale(2.7)', transformOrigin: '0 0', position: 'absolute', left: 14, top: 14, width: 645, height: 258 }}><Sequence width={645} height={258} layout="none"><Freeze frame={k}><Story pts={D.pts} hi={D.hi} first={D.first} last={D.last} t={{ obs: 'observat', adj: ['la aceeași poziție'], back: ['timp pe', 'spate'] }} /></Freeze></Sequence></div>
    </Up><Sim />
  </AbsoluteFill>;
}

/* Pictures of the Somn page: the wheel turns, a tap on Pornește, then the night clock. */
function Alarm() {
  const F = useCurrentFrame(), w = Math.round(tw(F, .9, 2.2, 0, 59, x => x)), run = tw(F, 3.35, 3.75), t = 60 + Math.max(0, Math.min(149, Math.floor((F - s(3.35)) / 2))), tap = tw(F, 2.8, 3.1), gone = tw(F, 3.15, 3.5), pic = n => staticFile(`somn/${String(n).padStart(3, '0')}.jpg`);
  return <AbsoluteFill><div style={{ position: 'absolute', left: 110, top: 0, width: 900, height: 1080, display: 'grid', alignContent: 'center', gap: 44 }}><Up at={.1} className="h1">Pui alarma.</Up><Up at={3.3} className="h1">Și pornești<br />somnul.</Up></div>
    <div className="phone" style={{ position: 'absolute', top: 85, left: 1180 }}><Img src={pic(w)} /><Img src={pic(t)} style={{ opacity: run }} /><i className="tap" style={{ opacity: tap * (1 - gone), transform: `scale(${1.5 - tap * .5 + gone * .5})` }} /></div><Sim /></AbsoluteFill>;
}

function Journal() {
  const F = useCurrentFrame(), up = tw(F, .1, 1), see = tw(F, .9, 3.3, 22, 97, io), z = tw(F, 3.5, 5.2, 0, 1, io), k = 1.06 + z * 1.15;
  // At rest the window is centred under the title. The camera then moves to the deepest drop, at (667, 560) in the page.
  const x = (1920 - 1440 * 1.06) / 2 * (1 - z) + (960 - 667 * k) * z, y = 222 * (1 - z) + (640 - 540 * k) * z;
  return <AbsoluteFill><div className="win" style={{ opacity: up, transform: `translate(${x}px,${y + (1 - up) * 120}px) scale(${k})` }}><Img src={staticFile('jurnal-gol.png')} /><Img src={staticFile('jurnal.png')} style={{ clipPath: `inset(0 ${100 - see}% 0 0)` }} /></div>
    <div className="veil" /><Up at={.2} className="h1 mid" style={{ position: 'absolute', top: 70, width: 1920 }}>Vezi fiecare scădere din noapte.</Up><Sim /></AbsoluteFill>;
}

function Positions() {
  const card = (n, at, top) => <Up at={at} y={60} className="crop" style={{ position: 'absolute', left: 830, top }}><Img src={staticFile(`card-${n}.png`)} style={{ width: 1010, display: 'block' }} /></Up>;
  return <AbsoluteFill><Up at={.2} className="h2" style={{ position: 'absolute', top: 400, left: 96 }}>Afli în ce<br />poziție respiri<br />cel mai prost.</Up>{card(0, .6, 120)}{card(1, 1.3, 560)}<Sim /></AbsoluteFill>;
}

function Explain() {
  const F = useCurrentFrame(), an = tw(F, 1.2, 1.7), go = tw(F, 2.9, 3.8, 0, 1, io);
  return <AbsoluteFill>
    <div style={{ position: 'absolute', left: 96, top: 0, width: 700, height: 1080, display: 'grid', alignContent: 'center', gap: 44 }}><Up at={.2} className="h2">Primești<br />o explicație.</Up><Up at={3} className="h2">Și un raport<br />pentru medic.</Up></div>
    <div className="paper" style={{ left: 776, top: 110, opacity: go, transform: `translateX(${(1 - go) * 160}px)` }}><Img src={staticFile('raport.png')} style={{ position: 'absolute', width: 1440 * 1.28, left: -272 * 1.28, top: -138 * 1.28 }} /></div>
    <Up at={.3} y={80} off={2.9} className="phone" style={{ position: 'absolute', top: 85, left: 1110 }}><Img src={staticFile('asistent-1.png')} /><Img src={staticFile('asistent-2.png')} style={{ opacity: an }} /></Up><Sim />
  </AbsoluteFill>;
}

/* A recording of the Wear OS app in the emulator, in a drawn watch case. */
function Watch() {
  return <AbsoluteFill><Up at={.2} className="h1" style={{ position: 'absolute', left: 110, top: 400, width: 850 }}>Noaptea ta,<br />și pe ceas.</Up>
    <Up at={.3} y={80} style={{ position: 'absolute', left: 1010, top: 0, width: 800, height: 1080 }}><div className="strap" /><div className="case"><div className="glass"><OffthreadVideo muted src={staticFile('ceas.mp4')} /></div></div></Up><Sim /></AbsoluteFill>;
}

function End() {
  return <AbsoluteFill><Sky /><Figure frame={329} style={{ width: 1180, left: 370, top: 415 }} />
    <Up at={.2} className="logo"><svg width="112" height="112" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12.5" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".35" /><path d="M3 13h5c2 0 2.5 7 5 7s3-12 5.5-12 2 5 4 5H25" fill="none" stroke="var(--coral)" strokeWidth="2.2" strokeLinecap="round" /></svg>SomnLens</Up>
    <Up at={.6} className="h3 mid" style={{ position: 'absolute', top: 258, width: 1920 }}>Dimineața, vezi cum a fost noaptea.</Up>
    <Up at={1} y={0} className="legal">Instrument de screening, nu de diagnostic. Prototip, HealthON 2026.</Up></AbsoluteFill>;
}

const ALL = { Alarm, Night, Average, Journal, Positions, Explain, Watch, End };
function Fade({ first, last, len, children }) {
  const F = useCurrentFrame(), o = (first ? 1 : interpolate(F, [0, s(FADE)], [0, 1], clamp)) * (last ? 1 : interpolate(F, [len, len + s(FADE)], [1, 0], clamp));
  return <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>;
}
export const Trailer = () => <AbsoluteFill className="trailer">{SCENES.map(([n, a, l], i) => { const C = ALL[n], first = !i, last = i === SCENES.length - 1; return <Sequence key={n} name={n} from={s(a)} durationInFrames={s(l) + (last ? 0 : s(FADE))}><Fade first={first} last={last} len={s(l)}><C /></Fade></Sequence>; })}</AbsoluteFill>;
