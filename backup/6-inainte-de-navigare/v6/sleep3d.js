/* A person asleep, in the position the night's JSON gives for each moment. Plain WebGL, no library.
   Sleep3D.mount(element, { positions: [{ p, from, to }], duration, start, drops?, play?, onTime? })
     -> { seek(second), play(), pause(), destroy() }, and it throws when WebGL is missing.
   play runs the whole night in `play` seconds and starts again. drops are the seconds of the oxygen drops: the two sensors glow. */
const Sleep3D = (() => {
  /* ---------- the body ---------- */
  // Directions are [toward the feet, toward the front of the body, toward the person's left]. roll turns the whole body on the mattress.
  // arm = upper arm, forearm, hand. leg = thigh, shin, foot. First the left one, then the right one.
  const sideways = flip => ({
    roll: 90 * flip, z: .13 * flip, spine: [-1, .06, -.09 * flip], side: [0, 0, 1], head: [-1, .16, .04 * flip], face: [.1, 1, 0],
    low: { arm: [[.12, .98, .1 * flip], [-.86, .5, .02 * flip], [-.95, .2, 0]], leg: [[.82, .57, .02 * flip], [.74, -.67, 0], [.75, .5, 0]] },
    top: { arm: [[.62, .62, .52 * flip], [.02, .86, .5 * flip], [-.1, .98, .12 * flip]], leg: [[.5, .84, .22 * flip], [.86, -.46, .22 * flip], [.8, .45, 0]] }
  });
  const L = sideways(1), R = sideways(-1), POSE = {
    spate: { roll: 0, z: 0, spine: [-1, .02, 0], side: [0, 0, 1], head: [-1, .2, 0], face: [.16, 1, -.22], arms: [[[.86, .02, .5], [.02, .6, -.8], [-.1, .06, -.99]], [[.9, -.06, -.5], [.97, .02, -.22], [1, .02, .05]]], legs: [[[1, .03, .13], [1, -.03, .05], [.35, .85, .34]], [[.97, .16, -.2], [.96, -.2, -.04], [.35, .85, -.4]]] },
    'stânga': { ...L, arms: [L.low.arm, L.top.arm], legs: [L.low.leg, L.top.leg] },
    dreapta: { ...R, arms: [R.top.arm, R.low.arm], legs: [R.top.leg, R.low.leg] },
    'față': { roll: 180, z: 0, spine: [-1, -.02, 0], side: [0, 0, 1], head: [-1, 0, 0], face: [.05, .22, -1], arms: [[[-.25, .02, 1], [-.95, .12, -.28], [-1, 0, -.2]], [[-.1, .02, -1], [-.9, .12, .3], [-1, 0, .25]]], legs: [[[1, 0, .16], [1, -.02, .04], [.93, .3, .1]], [[.74, 0, -.67], [.8, -.02, .6], [.93, .3, .1]]] },
    ridicat: { roll: 0, z: .34, spine: [-.02, 1, .03], side: [1, 0, 0], head: [0, .97, -.2], face: [0, -.28, -1], arms: [[[.42, -.9, -.06], [.1, -.62, -.78], [-.2, -.2, -.95]], [[-.42, -.9, -.06], [-.1, -.62, -.78], [.2, -.2, -.95]]], legs: [[[.1, -.04, -1], [.02, -1, -.1], [.12, -.1, -1]], [[-.1, -.04, -1], [-.02, -1, -.1], [-.12, -.1, -1]]] }
  };
  const TINT = { spate: [.95, .50, .64], lat: [.52, .64, 1], other: [.70, .66, .88] };
  const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  // Turning between two directions keeps the bones their length. Opposite directions go round through the front.
  const turn = (a, b, k) => { a = unit(a); b = unit(b); const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d < -.97) return k < .5 ? turn(a, [a[2] * .2, 1, a[0] * .2], k * 2) : turn([a[2] * .2, 1, a[0] * .2], b, k * 2 - 1); if (d > .9995) return unit(mix(a, b, k)); const w = Math.acos(d), s = Math.sin(w); return a.map((x, i) => (x * Math.sin((1 - k) * w) + b[i] * Math.sin(k * w)) / s); };
  const between = (a, b, k) => { let d = b.roll - a.roll; if (d > 180) d -= 360; if (d < -180) d += 360; const t3 = (x, y) => x.map((l, i) => l.map((v, j) => turn(v, y[i][j], k))); return { roll: a.roll + d * k, z: a.z + (b.z - a.z) * k, spine: turn(a.spine, b.spine, k), side: turn(a.side, b.side, k), head: turn(a.head, b.head, k), face: turn(a.face, b.face, k), arms: t3(a.arms, b.arms), legs: t3(a.legs, b.legs) }; };
  const LEN = { belly: .2, chest: .22, neck: .13, head: .145, sh: .155, hip: .085, arm: [.27, .235, .11], leg: [.42, .4, .15] };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Radii of the 21 joints, to keep the body on top of the mattress.
  const RAD = [.1, .11, .12, .06, .09, .075, .045, .032, .022, .075, .045, .032, .022, .09, .06, .04, .03, .09, .06, .04, .03];
  function joints(P) {
    const c = Math.cos(P.roll * Math.PI / 180), s = Math.sin(P.roll * Math.PI / 180), W = v => [v[0], v[1] * c - v[2] * s, -v[1] * s - v[2] * c], go = (a, d, l) => a.map((x, i) => x + d[i] * l);
    const up = W(unit(P.spine)), sd = W(unit(P.side)), J = [[.06, 0, P.z]]; J[1] = go(J[0], up, LEN.belly); J[2] = go(J[1], up, LEN.chest); const hd = W(unit(P.head)); J[3] = go(J[2], up, LEN.neck); J[4] = go(J[3], hd, LEN.head);
    [0, 1].forEach(i => { const g = i ? -1 : 1, a = 5 + i * 4, b = 13 + i * 4; J[a] = go(go(J[2], up, .055), sd, LEN.sh * g); J[b] = go(go(J[0], up, -.02), sd, LEN.hip * g); for (let k = 0; k < 3; k++) { J[a + k + 1] = go(J[a + k], W(unit(P.arms[i][k])), LEN.arm[k]); J[b + k + 1] = go(J[b + k], W(unit(P.legs[i][k])), LEN.leg[k]); } });
    let low = 9; for (const i of [0, 1, 2, 5, 9, 13, 17]) low = Math.min(low, J[i][1] - RAD[i]); J.forEach(q => { q[1] -= low + .022; });
    const onBed = q => Math.abs(q[2]) < .5 && Math.abs(q[0]) < 1.05; J.forEach((q, i) => { const pil = q[0] < -.5 && Math.abs(q[2]) < .32, f = (pil ? .075 : -.012) + RAD[i]; if (onBed(q) && q[1] < f && i > 2) q[1] = f; });
    let face = W(unit(P.face)); const cr = unit(J[4].map((x, i) => x - J[3][i])), d = face[0] * cr[0] + face[1] * cr[1] + face[2] * cr[2]; face = unit(face.map((x, i) => x - cr[i] * d));
    return { J, face, crown: cr, front: unit(cross(sd, up)) };
  }

  /* ---------- the picture: distances to soft shapes, one ray per pixel ---------- */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;uniform vec2 R;uniform vec3 J[21],F,C,N,E,X,Y,Z,TI,BC,BH,CC,HB;uniform float FO,BR,PU,GH;
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
vec3 hq(vec3 p){p-=J[4];return vec3(dot(p,cross(C,F)),dot(p,C),dot(p,F));}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float hair(vec3 q){float s=ell(q-vec3(0.,.012,-.010),vec3(.086,.112,.102));return max(s,(q.z-.045+max(-q.y,0.)*.75-max(q.y-.05,0.)*.5)*.8);}
float head(vec3 p){vec3 q=hq(p);float d=ell(q,vec3(.076,.104,.092));d=sm(d,ell(q-vec3(0.,-.052,.028),vec3(.048,.045,.055)),.04);d=sm(d,length(q-vec3(0.,-.018,.094))-.012,.028);d=min(d,ell(vec3(abs(q.x),q.y,q.z)-vec3(.084,-.012,.002),vec3(.012,.025,.017)));return min(d,hair(q));}
float shirt(vec3 p){float b=BR;float d=cap(p,J[5],J[9],.077+b*.5,.077+b*.5);d=sm(d,cap(p,J[2]+N*.012,J[1]+N*.004,.118+b,.103+b),.09);d=sm(d,cap(p,J[1],J[0],.103+b*.4,.100),.07);
 d=sm(d,cap(p,J[5],mix(J[5],J[6],.62),.066,.060),.05);return sm(d,cap(p,J[9],mix(J[9],J[10],.62),.066,.060),.05);}
float pants(vec3 p){float d=cap(p,J[13],J[17],.089,.089);d=sm(d,min(cap(p,J[13],J[14],.083,.064),cap(p,J[17],J[18],.083,.064)),.05);
 return min(sm(d,cap(p,J[14],mix(J[14],J[15],.9),.064,.052),.035),sm(d,cap(p,J[18],mix(J[18],J[19],.9),.064,.052),.035));}
float arm(vec3 p,vec3 a,vec3 b,vec3 c,vec3 d){float s=sm(cap(p,a,b,.048,.040),cap(p,b,c,.040,.028),.02);return sm(s,cap(p,c,d,.027,.021)-.004,.02);}
float skin(vec3 p){float d=sm(head(p),cap(p,J[3],mix(J[3],J[4],.5),.046,.044),.02);d=min(d,min(arm(p,J[5],J[6],J[7],J[8]),arm(p,J[9],J[10],J[11],J[12])));
 return min(d,min(sm(cap(p,J[14],J[15],.045,.032),cap(p,J[15],J[16],.036,.024),.03),sm(cap(p,J[18],J[19],.045,.032),cap(p,J[19],J[20],.036,.024),.03)));}
float body(vec3 p){vec3 q=abs(p-BC)-BH;float o=length(max(q,0.));if(o>.25)return o;return min(sm(shirt(p),pants(p),.03),skin(p));}
float matt(vec3 p){vec3 q=p-vec3(0.,-.13,0.);return bx(q,vec3(1.14,.13,.56),.085)-.004*sin(p.x*9.)*sin(p.z*9.)*step(-.12,q.y);}
float pill(vec3 p){vec3 q=p-vec3(-.80,.045,0.);q.y*=1.+.9*smoothstep(.1,.36,abs(q.z))+.6*smoothstep(.08,.2,abs(q.x));float h=length(p.xz-J[4].xz);q.y+=.035*exp(-h*h*45.)*step(J[4].y,.32);return bx(q,vec3(.21,.075,.36),.07)*.8;}
float base(vec3 p){float d=bx(p-vec3(0.,-.315,0.),vec3(1.19,.065,.60),.05);return min(d,bx(p-vec3(-1.20,-.04,0.),vec3(.055,.36,.62),.05));}
float bed(vec3 p){return min(min(matt(p),pill(p)),base(p));}
float map(vec3 p){return min(bed(p),body(p));}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/R.y;vec3 d=normalize(X*u.x*FO+Y*u.y*FO+Z),o=E;vec4 c=vec4(0.);
 vec3 c0=CC,hb=HB,m=1./d,k=abs(m)*hb,n=m*(o-c0),a1=-n-k,a2=-n+k;float t=max(max(a1.x,a1.y),a1.z),te=min(min(a2.x,a2.y),a2.z);bool hit=false;
 if(t<te){t=max(t,0.);for(int i=0;i<84;i++){float h=map(o+d*t);if(h<.0011){hit=true;break;}t+=h*.9;if(t>te)break;}}
 if(hit){vec3 p=o+d*t,nn=nor(p),l=normalize(vec3(-.45,.85,.5));float bd=body(p),be=bed(p);vec3 b;float gl=0.,sk=0.;
  if(bd<be){float s=shirt(p),q=pants(p),w=skin(p);if(min(s,q)<w){b=s<q?TI:TI*.74+vec3(.05,.05,.12);b*=1.-.10*smoothstep(.006,.0,abs(s-q));}
   else{vec3 h=hq(p);sk=1.;b=vec3(.97,.78,.70);if(head(p)<.004){if(hair(h)<.004){b=vec3(.25,.20,.42);sk=0.;}else{float ey=smoothstep(.0055,.002,abs(h.y-.006+.35*pow(abs(abs(h.x)-.032)/.018,2.)*.012))*smoothstep(.021,.017,abs(abs(h.x)-.032));b=mix(b,vec3(.36,.22,.36),ey*step(.04,h.z));b=mix(b,vec3(.86,.45,.47),smoothstep(.0055,.002,abs(h.y+.052))*smoothstep(.022,.016,abs(h.x))*step(.04,h.z));b=mix(b,vec3(1.,.62,.60),.35*exp(-60.*dot(vec2(abs(h.x)-.045,h.y+.025),vec2(abs(h.x)-.045,h.y+.025))*8.)*step(.0,h.z));}}}
   b=mix(b,vec3(.78,.76,.90),GH*.75);
   vec3 sp=J[2]+N*.128;float a=length(p-sp),f=length(p-J[8]);if(a<.034){b=vec3(.96);gl+=smoothstep(.016,.008,a);}if(f<.040){b=vec3(.96);gl+=smoothstep(.040,.02,abs(f-.030));}}
  else if(matt(p)<.003&&matt(p)<pill(p)){b=vec3(.95,.94,1.);b*=1.-.10*smoothstep(.012,.0,abs(p.y+.07));}else if(pill(p)<.004)b=vec3(1.,.985,1.);else b=vec3(.74,.69,.97);
  float ao=1.;for(int i=1;i<5;i++){float h=.028*float(i);ao-=(h-map(p+nn*h))*(2.1-.3*float(i));}ao=clamp(ao,.25,1.);
  float sh=1.,s=.03;for(int i=0;i<20;i++){float h=map(p+l*s);sh=min(sh,7.*h/s);s+=clamp(h,.025,.14);if(sh<.02||s>1.6)break;}sh=clamp(sh,0.,1.);
  float df=max(dot(nn,l),0.)*sh,sky=.5+.5*nn.y,rim=pow(1.-max(dot(nn,-d),0.),3.);
  vec3 q=b*(vec3(1.,.95,.90)*df*.72+mix(vec3(.50,.42,.72),vec3(.66,.74,.98),sky)*ao*.72);q+=rim*vec3(.95,.72,.95)*.26*ao;q+=sk*vec3(.30,.08,.06)*(1.-df)*.18*ao;
  vec3 hot=vec3(1.,.22,.36);q=mix(q,hot*1.15,clamp(gl,0.,1.)*(.45+.55*PU));q+=hot*PU*(.55*exp(-9.*length(p-J[2]-N*.1))+.6*exp(-13.*length(p-J[8])));
  q=q/(1.+max(q-.9,0.)*.6);c=vec4(q,1.);}
 else{float g=(-.385-o.y)/d.y;if(g>0.){vec3 p=o+d*g;float s=length(max(abs(p.xz)-vec2(1.05,.45),0.));c=vec4(vec3(.22,.17,.48),1.)*.34*exp(-s*s*9.);}}
 gl_FragColor=c;}`;

  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || /still/.test(location.search), smooth = k => k * k * k * (k * (k * 6 - 15) + 10);
  function mount(el, o) {
    const cv = document.createElement('canvas'), g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) throw Error('WebGL is not available');
    const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x) || 'shader'); return x; }, pr = g.createProgram();
    g.attachShader(pr, mk(g.VERTEX_SHADER, VS)); g.attachShader(pr, mk(g.FRAGMENT_SHADER, FS)); g.bindAttribLocation(pr, 0, 'a'); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error('shader link'); g.useProgram(pr);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    const U = {}, u = k => U[k] ??= g.getUniformLocation(pr, k), v3 = (k, v) => g.uniform3f(u(k), ...v);
    const S = (o.positions || []).filter(p => p.to > p.from), at = t => S.find(p => t < p.to) || S[S.length - 1] || { p: 'necunoscut', from: 0, to: o.duration }, D = [...(o.drops || [])].sort((a, b) => a - b);
    const look = p => ({ P: POSE[p] || POSE.spate, T: p === 'spate' ? TINT.spate : POSE[p] && p !== 'ridicat' ? TINT.lat : TINT.other, G: POSE[p] ? 0 : 1 });   // an unknown position is a grey figure
    let now = 0, name = at(0).p, A = look(name), B = A, k = 1, pulse = 0, next = 0, yaw = 0, ty = 0, run = !!o.play && !still(), seen = false, dead = false, raf = 0, last = 0, W = 0, H = 0, q = 1, slow = [], calm = false, shown = '', wait = 0, pause = 3000, tried = 0, born = performance.now();
    const mid = () => { const e = smooth(k); return k >= 1 ? B : { P: between(A.P, B.P, e), T: mix(A.T, B.T, e), G: A.G + (B.G - A.G) * e }; };
    function to(p) { if (p === name) return; A = mid(); B = look(p); name = p; k = still() ? 1 : 0; }
    function size(force) { const w = el.clientWidth, h = el.clientHeight; if (!cv.isConnected && W) return destroy(); if (!w || !h || (!force && w === W && h === H)) return; W = w; H = h; const s = Math.min(devicePixelRatio > 1 ? Math.min(devicePixelRatio, 2) : 1.5, Math.sqrt(1.05e6 / w / h)) * q; cv.width = Math.round(w * s); cv.height = Math.round(h * s); g.viewport(0, 0, cv.width, cv.height); kick(); }
    function draw(t) {
      const M = mid(), b = joints(M.P), lo = [9, 9, 9], hi = [-9, -9, -9]; b.J.forEach((j, i) => j.forEach((x, n) => { const r = RAD[i] + .06; lo[n] = Math.min(lo[n], x - r); hi[n] = Math.max(hi[n], x + r); }));
      g.uniform3fv(u('J[0]'), b.J.flat()); v3('F', b.face); v3('C', b.crown); v3('N', b.front); v3('TI', M.T); g.uniform1f(u('GH'), M.G); v3('BC', lo.map((x, i) => (x + hi[i]) / 2)); v3('BH', lo.map((x, i) => (hi[i] - x) / 2)); const b0 = [-1.28, -.4, -.66].map((x, i) => Math.min(x, lo[i] - .04)), b1 = [1.22, .36, .66].map((x, i) => Math.max(x, hi[i] + .04)); v3('CC', b0.map((x, i) => (x + b1[i]) / 2)); v3('HB', b0.map((x, i) => (b1[i] - x) / 2));
      g.uniform1f(u('BR'), still() ? .003 : .0065 * Math.sin(t / 620)); g.uniform1f(u('PU'), pulse);
      // The camera stays far enough for the whole bed, whatever the shape of the box.
      const a = .22 + yaw, e = o.tilt ?? .60, fo = .30, asp = W / H, dist = (o.near ?? 1) * Math.max(1.4 / (fo * asp), (o.tall ?? .94) / fo) + .3, f = [-.02, o.lift ?? -.07, 0], dir = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], E = f.map((x, i) => x + dir[i] * dist), Z = dir.map(x => -x), X = unit(cross(Z, [0, 1, 0])), Y = cross(X, Z);
      v3('E', E); v3('X', X); v3('Y', Y); v3('Z', Z); g.uniform1f(u('FO'), fo); g.uniform2f(u('R'), cv.width, cv.height); g.drawArrays(g.TRIANGLES, 0, 3);
    }
    function frame(t) {
      raf = 0; if (dead) return; if (!cv.isConnected) return destroy(); if (!seen || document.hidden || !W) { last = 0; return; }
      const live = !still(), gap = last ? t - last : 0, moving = k < 1 || run || Math.abs(ty - yaw) > .001 || pulse > .01; if (live && !moving && last && t - last < 40) return kick();   // only breathing: 25 pictures a second are enough
      const dt = last ? Math.min(100, t - last) : 16; last = t;
      if (run) { const was = now; now += dt / 1000 * o.duration / o.play; if (now >= o.duration) { now = 0; next = 0; } to(at(now).p); while (next < D.length && D[next] <= now) { if (D[next] >= was) pulse = 1; next++; } o.onTime?.(now, name); }
      k = calm ? 1 : Math.min(1, k + dt / 1500); pulse *= Math.exp(-dt / 260); yaw = live ? yaw + (ty - yaw) * (1 - Math.exp(-dt / 90)) : ty;
      // Too slow: first fewer pixels, then, on a computer without a real graphics card, one picture per position instead of movement.
      // The computer may only be busy for a moment, so try again after 3 seconds, and wait longer each time that fails. The first second after loading doesn't count.
      const key = name + yaw.toFixed(2) + cv.width + cv.height; if (!calm || key !== shown) draw(t - born); shown = key;
      const drop = () => { if (tried) pause = t - tried < 4000 ? Math.min(pause * 2, 48e3) : 3000; tried = 0; wait = t + pause; };
      if (live && moving && wait && t > wait && (calm || q < 1)) { wait = 0; tried = t; slow = []; if (calm) { calm = false; if (q < 1) wait = t + 3000; } else { q = Math.min(1, q * 1.6); if (q < 1) wait = t + 3000; size(true); } }
      if (live && moving && !calm && gap && t - born > 1000) { slow.push(gap); const n = gap > 60 ? 5 : 24; if (slow.length >= n) { const m = slow.sort((a, b) => a - b)[slow.length >> 1]; slow = []; if (m > 26 && q > .4) { q = Math.max(.4, q * (m > 60 ? .5 : .8)); drop(); size(true); } else if (m > 70) { calm = true; drop(); } } }
      if (live) kick(); else last = 0;
    }
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
    // Drag sideways to look around. Vertical movement still scrolls the page.
    let d = null; cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab'; cv.setAttribute('aria-hidden', 'true');
    cv.onpointerdown = e => { d = [e.clientX, ty]; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (d) { ty = Math.max(-1.1, Math.min(.75, d[1] - (e.clientX - d[0]) * .006)); kick(); } }; cv.onpointerup = cv.onpointercancel = () => { d = null; };
    cv.addEventListener('webglcontextlost', () => { if (!dead) { destroy(); o.fail?.(); } });
    function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', kick); g.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); }
    el.append(cv); const ro = new ResizeObserver(() => size()), io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; last = 0; if (seen) kick(); }); ro.observe(el); io.observe(el); document.addEventListener('visibilitychange', kick); size();
    return {
      seek(s) { now = Math.max(0, Math.min(o.duration, s)); next = D.findIndex(x => x >= now); if (next < 0) next = D.length; to(at(now).p); if (!last) { k = performance.now() - born < 400 ? 1 : k; } kick(); },
      play() { if (o.play) { run = true; kick(); } }, pause() { run = false; kick(); }, destroy,
      get state() { return { now, name, k, run, dead, pulse, q, yaw, calm }; }
    };
  }
  return { mount, joints, POSE };
})();
