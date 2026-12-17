/* The nights as a landscape. One ridge per night, oldest at the back; every peak is a drop in oxygen.
   Input is the JSON made by Core.scene. Height and time are exact, the width of a peak and the folds on the slopes are drawn.
   terrain(el, {nights}, opts) returns { select, replay } or null when WebGL is missing, so the caller can show the 2D version. */
import { Renderer, Camera, Transform, Geometry, Program, Mesh, Vec3 } from 'ogl';

const NC = 17, GAP = .74, UNIT = .165, MIN = 60000, SIDE = { 'stânga': 1, dreapta: 1, 'față': 1 };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), DARK = rgb('#4a45a6'), VIO = rgb('#9b6cd6'), LIT = rgb('#ffb9b0'), BLUE = rgb('#8fa4ef'), PALE = rgb('#e3e9ff'), FOG = rgb('#cfc6f5'), HOT = rgb('#dc3f64');
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || /still/.test(location.search);
const ease = x => 1 - Math.pow(1 - x, 3), p2 = n => String(n).padStart(2, '0');
const wob = (x, s) => Math.sin(x * 7.3 + s) * .5 + Math.sin(x * 17.1 + s * 2.3) * .3 + Math.sin(x * 41 + s * 5.1) * .2;

const VS = `precision highp float;attribute vec3 position;attribute vec2 slope;attribute vec4 info;
uniform mat4 viewMatrix,projectionMatrix;uniform float uW,uH,uZ;varying vec3 vN;varying vec4 vI;varying float vD;varying float vY;
void main(){vec3 p=vec3(position.x*uW,position.y*uH,position.z+uZ);vN=vec3(-slope.x*uH/uW,1.,-slope.y*uH);vI=info;vY=position.y*uH;vec4 v=viewMatrix*vec4(p,1.);vD=-uZ;gl_Position=projectionMatrix*v;}`;
// info: back 0..1, side 0..1, counted drop 0..1, signal 0..1
const FS = `precision highp float;varying vec3 vN;varying vec4 vI;varying float vD;varying float vY;uniform float uFog,uFar;uniform vec3 DARK,VIO,LIT,BLUE,PALE,FOG,HOT;
void main(){vec3 n=normalize(vN);float l=clamp(.5+dot(n,normalize(vec3(-.75,.28,.35)))*.62-.12,0.,1.);l=l*l*(3.-2.*l);
 vec3 mid=mix(mix(FOG*.92,BLUE,vI.y),VIO,vI.x),lit=mix(mix(FOG,PALE,vI.y),LIT,vI.x),dk=mix(mix(FOG*.8,vec3(.42,.49,.82),vI.y),DARK,vI.x);
 vec3 c=l<.5?mix(dk,mid,l*2.):mix(mid,lit,l*2.-1.);c=mix(c,HOT*(.72+.5*l),vI.z*smoothstep(.35,1.3,vY)*.92);
 c=mix(c,FOG,smoothstep(.55,.0,vY)*.85);
 if(vI.w<.5){float s=step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)/14.));c=mix(FOG,vec3(1.),.25+.3*s);}
 c=mix(c,FOG,clamp(uFog+vD/uFar*.5,0.,.94));gl_FragColor=vec4(c,1.);}`;
const GV = `precision highp float;attribute vec3 position;uniform mat4 viewMatrix,projectionMatrix;varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const GF = `precision highp float;varying vec2 q;uniform vec3 FOG;uniform float uFar;void main(){float a=smoothstep(-uFar-34.,-uFar+3.,q.y);gl_FragColor=vec4(FOG,1.)*a;}`;
// The line along the crest of the selected night, a fixed number of pixels wide.
const LV = `precision highp float;attribute vec3 position;attribute vec3 other;attribute vec2 side;attribute float hot;uniform mat4 viewMatrix,projectionMatrix;uniform float uW,uH,uZ,uT;uniform vec2 uR;varying float vH;
vec4 P(vec3 a){return projectionMatrix*viewMatrix*vec4(a.x*uW,a.y*uH+.015,a.z+uZ,1.);}
void main(){vec4 a=P(position),b=P(other);vec2 d=normalize((b.xy/b.w-a.xy/a.w)*uR*side.y+1e-6);a.xy+=vec2(-d.y,d.x)*side.x*uT/uR*a.w;a.z-=.002*a.w;vH=hot;gl_Position=a;}`;
const LF = `precision highp float;varying float vH;uniform float uA;uniform vec3 HOT;void main(){gl_FragColor=vec4(mix(vec3(1.),HOT,vH),1.)*uA;}`;

// Minutes from noon on the evening the night started, so clock hours line up.
const from = n => { const d = new Date(n.start); return (d.getHours() + 12) % 24 * 60 + d.getMinutes() + d.getSeconds() / 60; };
const hhmm = m => { const t = Math.floor(m + 720) % 1440; return p2(Math.floor(t / 60)) + ':' + p2(t % 60); };

function build(n, i, t0, span, nx, wide) {
  const a = from(n), len = n.spo2.length, step = len / (nx - 1), w = Math.min(3.2 * wide, span / 70 * wide), U = n.usual ?? 96, D = n.drops.map((d, j) => { const u = Math.sin(d[0] * 12.9898 + i) * 43758.5453, e = u - Math.floor(u); return [d[0] / 60, Math.max(0, U - d[2]), .6 + e, 1.6 - e]; });   // uneven sides, so no two peaks look alike
  const H = [], C = [], I = [], Z = [], at = m => n.spo2[Math.max(0, Math.min(len - 1, Math.floor(m)))];
  for (let x = 0; x < nx; x++) {
    const m = x * step, v = at(m), p = n.pos.find(g => m < g[1]) || n.pos[n.pos.length - 1]; let h = 0, c = 0;
    if (v != null) {
      // Half a step of tolerance, so a peak between two points keeps its full height.
      for (const [s, d, wl, wr] of D) { const q = Math.max(0, Math.abs(m - s) - step / 2) / w / (m < s ? wl : wr); if (q > 14) continue; const k = 1 / (1 + q * 1.1 + q * q * .5) * Math.max(0, 1 - q / 14), e = d * k; if (e > h) { h = e; c = k; } }
      const near = D.some(([s]) => Math.abs(m - s) < 1.6); if (!near) { const r = Math.min(3, Math.max(0, U - v)); if (r > h) { h = r; c = 0; } }
    }
    H.push(h); C.push(c); I.push(p?.[2] === 'spate' ? 1 : 0, SIDE[p?.[2]] ? 1 : 0, v == null ? 0 : 1); Z.push(wob(x * step / 60 * 1.7, i * 1.9) * GAP * .2);
  }
  const N = nx * NC, pos = new Float32Array(N * 3), slope = new Float32Array(N * 2), info = new Float32Array(N * 4), g = new Float32Array(N), X = x => (a + x * step - t0) / span - .5;
  for (let x = 0; x < nx; x++) for (let c = 0; c < NC; c++) {
    const k = x * NC + c, q = c / (NC - 1) * 2 - 1, r = Math.abs(q), u = (x * step + q * 5) / wide, fold = Math.abs(wob(u / 17, i * 3.7 + (q > 0 ? 9 : 0))) + .5 * Math.abs(wob(u / 6.5, i * 1.3 + 4)), f = Math.pow(1 - r, 1.15) * (1 + (.55 - fold) * 2.2 * r * (1 - r));
    pos.set([X(x), g[k] = H[x] * UNIT * f, q * GAP * .5 + Z[x] * (1 - r * r)], k * 3); info.set([I[x * 3], I[x * 3 + 1], C[x] * (1 - r * .75), I[x * 3 + 2]], k * 4);
  }
  for (let x = 0; x < nx; x++) for (let c = 0; c < NC; c++) { const x0 = Math.max(0, x - 1), x1 = Math.min(nx - 1, x + 1), c0 = Math.max(0, c - 1), c1 = Math.min(NC - 1, c + 1); slope.set([(g[x1 * NC + c] - g[x0 * NC + c]) / ((x1 - x0) * step / span), (g[x * NC + c1] - g[x * NC + c0]) / ((c1 - c0) / (NC - 1) * GAP)], (x * NC + c) * 2); }
  const ix = new Uint16Array((nx - 1) * (NC - 1) * 6); let o = 0; for (let x = 0; x < nx - 1; x++) for (let c = 0; c < NC - 1; c++) { const k = x * NC + c; ix.set([k, k + 1, k + NC, k + 1, k + NC + 1, k + NC], o); o += 6; }
  const crest = H.map((h, x) => [X(x), h * UNIT, Z[x]]);
  return { n, a, len, step, crest, ok: x => I[x * 3 + 2] === 1, hot: C, pos, slope, info, ix };
}

export function terrain(el, data, o = {}) {
  const small = el.clientWidth < 600, all = data.nights.filter(n => n.spo2.length > 1), want = all.findIndex(n => n.id === o.sel), most = small ? 7 : 14, end = want < 0 ? all.length : Math.min(all.length, Math.max(want + 1, most));
  const nights = all.slice(Math.max(0, end - most), end), K = nights.length, tall = o.tall || (small ? .7 : 1); if (!K) return null;   // the latest nights, or the ones up to the chosen night
  const cv = document.createElement('canvas'), probe = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }) || cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!probe) return null;
  const R = new Renderer({ canvas: cv, webgl: probe instanceof (window.WebGL2RenderingContext || Object) ? 2 : 1, alpha: true, antialias: true, premultipliedAlpha: true, dpr: Math.min(devicePixelRatio || 1, small ? 1.75 : 2) }), gl = R.gl; gl.clearColor(0, 0, 0, 0);
  const t0 = Math.min(...nights.map(from)), t1 = Math.max(...nights.map(n => from(n) + n.spo2.length)), span = Math.max(1, t1 - t0), far = Math.max(1, (K - 1) * GAP);
  const rows = nights.map((n, i) => build(n, i, t0, span, small ? 260 : 440, o.wide || (small ? 3 : 1.1))), col = { DARK, VIO, LIT, BLUE, PALE, FOG, HOT }, U = Object.fromEntries(Object.entries(col).map(([k, v]) => [k, { value: v }]));
  const scene = new Transform(), cam = new Camera(gl, { fov: o.fov || 22, near: 1, far: 80 }), shared = { uW: { value: 10 }, uFar: { value: far } };
  const G = new Program(gl, { vertex: GV, fragment: GF, uniforms: { FOG: U.FOG, uFar: shared.uFar }, depthTest: false, depthWrite: false, cullFace: null, transparent: true }); G.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const ground = new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array([-60, -.02, 9, 60, -.02, 9, -60, -.02, -60, 60, -.02, -60]) }, index: { data: new Uint16Array([0, 1, 2, 2, 1, 3]) } }), program: G, frustumCulled: false }); ground.setParent(scene);
  const P = new Program(gl, { vertex: VS, fragment: FS, cullFace: null, uniforms: { ...U, ...shared, uH: { value: 1 }, uZ: { value: 0 }, uFog: { value: 0 } } });
  const L = new Program(gl, { vertex: LV, fragment: LF, cullFace: null, transparent: true, depthWrite: false, uniforms: { ...shared, HOT: U.HOT, uH: { value: 1 }, uZ: { value: 0 }, uR: { value: [1, 1] }, uT: { value: 2 }, uA: { value: 1 } } }); L.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  rows.forEach((r, i) => {
    r.h = 0; r.fog = 0;
    const m = new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: r.pos }, slope: { size: 2, data: r.slope }, info: { size: 4, data: r.info }, index: { data: r.ix } }), program: P, frustumCulled: false });
    m.onBeforeRender(() => { P.uniforms.uH.value = r.h; P.uniforms.uZ.value = r.z; P.uniforms.uFog.value = r.fog; }); m.setParent(scene); r.mesh = m;
  });

  let sel = K - 1, line = null, yaw = 0, pitch = 0, ty = 0, tp = 0, t = still() || o.rise === false ? 1 : 0, W = 0, H = 0, raf = 0, last = 0, seen = false, dead = false;
  const goal = rows.map((_, i) => ({ h: 1, fog: 0, z: -(K - 1 - i) * GAP }));
  function crest(r) {
    const n = r.crest.length, p = [], q = [], s = [], h = [], ix = [];
    for (let i = 0; i < n; i++) { const a = r.crest[i], end = i === n - 1, b = r.crest[end ? i - 1 : i + 1]; for (const k of [-1, 1]) { p.push(...a); q.push(...b); s.push(k, end ? -1 : 1); h.push(r.hot[i] * Math.min(1, a[1] / 1.1)); } if (!end && r.ok(i) && r.ok(i + 1)) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const m = new Mesh(gl, { geometry: new Geometry(gl, { position: { size: 3, data: new Float32Array(p) }, other: { size: 3, data: new Float32Array(q) }, side: { size: 2, data: new Float32Array(s) }, hot: { size: 1, data: new Float32Array(h) }, index: { data: new Uint16Array(ix) } }), program: L, frustumCulled: false, renderOrder: 9 });
    m.onBeforeRender(() => { L.uniforms.uH.value = r.h; L.uniforms.uZ.value = r.z; }); return m;
  }
  function choose(i) {
    sel = i; if (o.hero) return;
    rows.forEach((r, j) => { goal[j] = { h: j > i ? 0 : 1, fog: j === i ? 0 : .3, z: (j - i) * GAP }; });   // the chosen night comes to the front; newer ones sink into the ground
    line?.setParent(null); line?.geometry.remove(); line = crest(rows[i]); line.setParent(scene);
  }

  /* ---------- labels, as page text over the canvas ---------- */
  const box = document.createElement('div'); box.className = 'ter-l'; const V = new Vec3();
  const proj = (x, y, z) => { V.set(x * shared.uW.value, y, z); cam.project(V); return [(V[0] + 1) / 2 * W, (1 - V[1]) / 2 * H]; };
  const marks = []; let pill = null;
  function labels() {
    box.replaceChildren(); marks.length = 0; pill = null; if (o.hero) return; const r = rows[sel], add = (c, s, f) => { const e = document.createElement('span'); e.className = c; e.textContent = s; box.append(e); marks.push([e, f]); return e; };
    const st = [5, 10, 20, 30, 60, 120, 180].find(s => r.len / s <= W / 78) || 240, lo = Math.ceil((r.a + 720) / st) * st - 720;
    for (let m = lo; m <= r.a + r.len; m += st) add('ter-h', hhmm(m), () => proj((m - t0) / span - .5, 0, r.z + GAP * .5 + .12));
    const d = [...r.n.drops].sort((a, b) => a[2] - b[2])[0]; if (d) { const x = (r.a + d[0] / 60 - t0) / span - .5, y = Math.max(0, (r.n.usual ?? 96) - d[2]) * UNIT; pill = add('ter-d', `${Math.round(d[2])}% la ${hhmm(r.a + d[0] / 60)}`, () => proj(x, y * r.h, r.z)); }
  }
  function place() { for (const [e, f] of marks) { const [x, y] = f(), w = e.offsetWidth / 2, q = Math.max(w + 6, Math.min(W - w - 6, x)); e.hidden = !e.classList.contains('ter-d') && Math.abs(q - x) > 1; e.style.transform = `translate(${(q - w).toFixed(1)}px,${y.toFixed(1)}px)`; } }

  /* ---------- drawing: only when something moves ---------- */
  function frame(now) {
    raf = 0; if (dead) return; if (!cv.isConnected) return destroy(); if (!seen || document.hidden || !W) return;
    const dt = Math.min(50, now - (last || now - 16)); last = now; let busy = false; const k = still() ? 1 : 1 - Math.exp(-dt / 110);
    if (t < 1) { t = Math.min(1, t + dt / 950); busy = true; }
    for (const [i, r] of rows.entries()) { const g = goal[i], f = K > 1 ? i / (K - 1) : 0, rise = ease(Math.max(0, Math.min(1, (t - f * .45) / .55))); r.hh = r.hh == null ? g.h : r.hh + (g.h - r.hh) * k; r.z = r.z == null ? g.z : r.z + (g.z - r.z) * k; if (Math.abs(g.z - r.z) > .003) busy = true; r.mesh.visible = r.hh > .01; r.fog += (g.fog - r.fog) * (r.was ? k : 1); r.was = true; r.h = r.hh * rise * tall; if (Math.abs(g.h - r.hh) + Math.abs(g.fog - r.fog) > .002) busy = true; }
    yaw += (ty - yaw) * k; pitch += (tp - pitch) * k; if (Math.abs(ty - yaw) + Math.abs(tp - pitch) > .0004) busy = true;
    look(); L.uniforms.uA.value = t; R.render({ scene, camera: cam, sort: false }); place(); box.style.opacity = t < .75 ? 0 : 1; if (busy) kick(); else last = 0;
  }
  const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  function look() {
    const d = 14, a = (o.tilt || 12) / 57.3 + pitch, cz = -far * .42, cy = o.lift ?? .9;   // turn around the middle of the landscape
    const D = d - cz; cam.position.set(Math.sin(yaw) * Math.cos(a) * D, cy + Math.sin(a) * D, cz + Math.cos(yaw) * Math.cos(a) * D); cam.lookAt([0, cy, cz]); cam.updateMatrixWorld();
  }
  function size() {
    const w = el.clientWidth, h = el.clientHeight; if (!cv.isConnected) return destroy(); if (!w || !h || (w === W && h === H)) return; const nw = w !== W; W = w; H = h;
    R.setSize(w, h); cam.perspective({ aspect: w / h }); look(); const front = 2 * cam.position.distance(new Vec3(0, 0, 0)) * Math.tan(cam.fov / 2 * Math.PI / 180) * w / h; shared.uW.value = front * (o.fill || .93);
    L.uniforms.uR.value = [w, h]; L.uniforms.uT.value = w < 600 ? 1.6 : 2.2; if (nw) labels(); kick();
  }
  function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', tilt); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); box.remove(); }

  /* ---------- reading and turning ---------- */
  // The visible ridge under the pointer: from the front, the first one whose crest is above it.
  function hit(px, py) {
    let best = null;
    for (let i = o.hero ? K - 1 : sel; i >= 0; i--) { const r = rows[i]; let b = 1e9, x = 0, y = 0, top = 1e9; for (let j = 0; j < r.crest.length; j++) { const c = r.crest[j], q = proj(c[0], c[1] * r.h, r.z + c[2]), e = Math.abs(q[0] - px); if (e < b) { b = e; x = j; } if (e < 4) top = Math.min(top, q[1]); if (b === e) y = q[1]; } y = Math.min(y, top); if (b > 14) continue; best = { i, x }; if (py >= y - 5) break; if (i === 0 && py < y - 40) return null; }
    return best;
  }
  const info = h => { const r = rows[h.i], m = Math.min(r.len - 1, Math.floor(h.x * r.step)), d = r.n.drops.reduce((a, d) => { const q = Math.abs(d[0] / 60 - h.x * r.step); return q < (a ? a.q : Math.max(2, 5 * r.len / W)) ? { q, d } : a; }, null)?.d, p = r.n.pos.find(g => m < g[1]); return { night: r.n, index: h.i, time: hhmm(r.a + (d ? d[0] / 60 : h.x * r.step)), spo2: d ? d[2] : r.n.spo2[m], drop: !!d, seconds: d?.[1], pos: p?.[2] || 'necunoscut' }; };
  const tilt = e => { if (e.pointerType === 'touch' || !seen) return; ty = (e.clientX / innerWidth - .5) * -.1; tp = (e.clientY / innerHeight - .5) * .05; kick(); };
  if (o.hero) { if (!still()) addEventListener('pointermove', tilt, { passive: true }); }
  else {
    let d = null; cv.style.touchAction = 'pan-y'; const rel = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, out = () => { d = null; o.tip?.(null); cv.style.cursor = ''; };
    cv.onpointerdown = e => { d = { x: e.clientX, y: ty, go: false, t: e.pointerType === 'touch' }; };
    cv.onpointermove = e => {
      if (d && !d.go && Math.abs(e.clientX - d.x) > 8) { d.go = true; try { cv.setPointerCapture(e.pointerId); } catch { } o.tip?.(null); }
      if (d?.go) { ty = Math.max(-.35, Math.min(.35, d.y - (e.clientX - d.x) * .0022)); if (still()) yaw = ty; kick(); return; }
      const h = hit(...rel(e)); cv.style.cursor = h && h.i !== sel ? 'pointer' : 'grab'; o.tip?.(h && info(h), e);
    };
    cv.onpointerup = e => { const g = d?.go, touch = d?.t; d = null; if (g) return; const h = hit(...rel(e)); if (!h) return; o.tip?.(info(h), e); if (h.i !== sel) o.pick?.(rows[h.i].n.id); else if (touch) setTimeout(() => o.tip?.(null), 1800); };
    cv.onpointerleave = out; cv.onpointercancel = out;
  }
  cv.addEventListener('webglcontextlost', () => { if (dead) return; destroy(); o.fail?.(); });

  const i0 = o.sel == null ? K - 1 : nights.findIndex(n => n.id === o.sel); choose(i0 < 0 ? K - 1 : i0);
  cv.style.cssText += ';display:block;width:100%;height:100%'; el.append(cv, box);
  const ro = new ResizeObserver(size), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { last = 0; kick(); } }); ro.observe(el); io.observe(cv); size();
  return { select(id) { const i = nights.findIndex(n => n.id === id); if (i < 0) return false; choose(i); labels(); kick(); return true; }, replay() { if (!still()) { t = 0; kick(); } }, destroy, get state() { return { sel: nights[sel].id, t, nights: K, yaw, dead }; }, at: (x, y) => { const h = hit(x, y); return h && info(h); }, crestOf(id, s) { const r = rows[nights.findIndex(n => n.id === id)], d = r.n.drops.find(q => q[0] === s), x = (r.a + s / 60 - t0) / span - .5; return proj(x, Math.max(0, r.n.usual - d[2]) * UNIT * r.h, r.z); } };
}
