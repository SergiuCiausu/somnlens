/* Code-drawn 3D art. Each slot is replaced by assets/<name>.png when that file exists. */
const Art = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /still/.test(location.search);

  function slot(el) {
    const img = new Image(); img.alt = ''; img.className = 'slot-img';
    img.onload = () => { el.classList.add('has-img'); el.append(img); };
    img.src = 'assets/' + el.dataset.slot + '.png';
  }

  /* ---------- voxel-space mountains ---------- */
  function mountains(cv, o = {}) {
    const W = cv.width = o.w || 1300, H = cv.height = o.h || 620, g = cv.getContext('2d'), N = 512;
    let s = o.seed || 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const P = new Float32Array(N * N).map(rnd);
    const ns = (x, y, p) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = (a, b) => P[(((b % p) + p) % p) * N + (((a % p) + p) % p)]; return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; };
    const M = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1, f = 5, h = 0, w = 1, t = 0; for (let k = 0; k < 6; k++) { let r = 1 - Math.abs(ns(x / N * f, y / N * f, f) * 2 - 1); r *= r; h += r * a * w; w = Math.min(1, r * 1.5); t += a; a *= .47; f *= 2; } M[y * N + x] = Math.pow(h / t, 1.25); }
    const at = (x, y) => { x = ((x % N) + N) % N; y = ((y % N) + N) % N; const a = x | 0, b = y | 0, c = (a + 1) % N, d = (b + 1) % N, u = x - a, v = y - b; return (M[b * N + a] * (1 - u) + M[b * N + c] * u) * (1 - v) + (M[d * N + a] * (1 - u) + M[d * N + c] * u) * v; };
    const im = g.createImageData(W, H), D = im.data, pal = o.pal || { lit: [255, 176, 168], mid: [150, 112, 205], dark: [44, 44, 122], fog: [196, 190, 240] };
    const cx = o.x || 130, cy = o.y || 60, hor = H * (o.hor || .34), cam = o.cam || 15, sc = o.scale || 62;
    for (let x = 0; x < W; x++) {
      const an = (x / W - .5) * 1.05, dx = Math.sin(an), dy = Math.cos(an); let top = H, z = 22, dz = .3;
      while (z < 330 && top > 0) {
        const px = cx + dx * z, py = cy + dy * z, h = at(px, py), env = Math.min(1, Math.max(0, (z - 30) / 120));
        const y = Math.max(0, ((cam - h * env * sc) / z * W * .8 + hor) | 0);
        if (y < top) {
          const nx = at(px - 1.1, py) - at(px + 1.1, py), ny = at(px, py - 1.1) - at(px, py + 1.1);
          const l = Math.max(0, Math.min(1, .46 - nx * 6.5 + ny * 1.6)), e = Math.min(1, h * 1.5), fog = Math.pow(Math.min(1, z / 330), 1.15) * .82;
          const k = l * l * (3 - 2 * l); let c = [0, 1, 2].map(i => k < .5 ? pal.dark[i] + (pal.mid[i] - pal.dark[i]) * k * 2 : pal.mid[i] + (pal.lit[i] - pal.mid[i]) * (k * 2 - 1) * (.45 + .55 * e));
          for (let j = y; j < top; j++) { const q = (j * W + x) * 4; for (let i = 0; i < 3; i++) D[q + i] = c[i] + (pal.fog[i] - c[i]) * fog; D[q + 3] = 255; }
          top = y;
        }
        z += dz; dz *= 1.0035;
      }
    }
    g.putImageData(im, 0, 0);
  }

  /* ---------- WebGL ---------- */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const NOISE = `precision highp float;uniform vec2 R;uniform float T;uniform vec2 Y;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}`;

  // MODE 0 = pastel glass bubble, 1 = neon core with rings, 2 = velvet planet with orbit
  const ORB = NOISE + `uniform float M;
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);float br=1.+.018*sin(T*.9);float rad=(M<.5?.84:M<1.5?.60:.56)*br;
 float r=length(u);vec3 c=vec3(0.);float al=0.;vec2 q=u/rad;float d=dot(q,q);
 if(d<1.){float z=sqrt(1.-d);vec3 nn=vec3(q,z);float fr=pow(1.-z,2.4);vec3 sp=nn;sp.xz*=ro(T*.12+Y.x);sp.yz*=ro(.35+Y.y);
  if(M<.5){
   vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.62)+z*1.25+q.y*.25+.1*sin(T*.3)));irid=mix(vec3(.62,.72,1.),irid,.5);
   float s=0.,g=0.;vec3 p=nn*.95,v=normalize(vec3(-q*.35,-1.));for(int i=0;i<14;i++){vec3 w=p;w.xz*=ro(T*.12+Y.x);w.yz*=ro(.4+Y.y);w+=.35*vec3(n(w*2.+T*.1),n(w*2.2+3.),n(w*1.9+5.));float f=fb(w*2.3);float b=exp(-abs(w.y-.22*sin(w.x*3.)-.22)*9.);s+=smoothstep(.42,.75,f)*.10;g+=b*smoothstep(.35,.7,f)*.16;p+=v*.13;if(dot(p,p)>1.)break;}
   vec3 deep=mix(vec3(.30,.36,.80),vec3(.60,.44,.80),q.y*.5+.5);
   c=mix(vec3(.80,.86,1.),deep,clamp(s*1.5+.18,0.,.85));c+=vec3(1.,.50,.42)*g;al=clamp(.30+s*.8+g+fr*.8,0.,.97);
   c=mix(c,irid*1.08,clamp(fr*1.5,0.,.85));
   vec2 k=(q-vec2(.16,-.26))/.33;float kd=dot(k,k);if(kd<1.){float kz=sqrt(1.-kd),kf=pow(1.-kz,2.);vec3 ki=.6+.4*cos(6.2831*(vec3(.1,.4,.7)+kz*1.1));c=mix(c,mix(vec3(.86,.78,.98),ki,.6),.30+kf*.6);c+=vec3(1.,.58,.45)*exp(-length(k-vec2(.1,-.15))*4.5)*.8;c+=smoothstep(.2,.0,length(k-vec2(-.36,.42)))*.9;al=max(al,.85);}
   float hl=smoothstep(.17,.0,length((q-vec2(-.44,.56))*vec2(1.,1.5)));float h2=smoothstep(.035,.0,abs(length(q)-.90))*smoothstep(.1,.9,q.y*.5-q.x*.6+.2);float h3=smoothstep(.05,.0,abs(length(q)-.86))*smoothstep(.2,1.,-q.y*.7+q.x*.5);
   c+=hl*.9+h2*.55+h3*vec3(1.,.75,.8)*.6;al=max(al,max(hl,max(h2,h3)*.8));
  }else if(M<1.5){
   float w=0.;for(int i=0;i<5;i++){float fi=float(i);float y=.20*sin(q.x*(3.2+fi*.5)+T*(.7+fi*.12)+fi*1.1)*(1.-q.x*q.x);w+=.0075/(abs(q.y-y)+.006)*(1.-fi*.13);}
   vec3 tint=mix(vec3(.36,.52,1.),vec3(1.,.36,.66),smoothstep(-.8,.8,q.x));float f=fb(sp*3.);
   c=vec3(.035,.04,.12)+tint*f*f*.30+tint*min(w,1.6)*.62+tint*fr*1.2;c+=smoothstep(.30,.0,length((q-vec2(-.35,.55))*vec2(1.,2.)))*.22;al=.97;
  }else{
   float f=fb(sp*3.2),g=fb(sp*16.);float li=clamp(dot(nn,normalize(vec3(-.5,.65,.6))),0.,1.);
   c=mix(vec3(.16,.13,.36),vec3(.74,.66,.94),li*.85+.12)*(.55+.55*f+.35*g);float cr=0.;for(int i=0;i<6;i++){float fi=float(i);vec3 dd=normalize(vec3(sin(fi*2.4+.4),sin(fi*1.7)*.7,cos(fi*2.4+.4)));cr+=exp(-(1.-dot(sp,dd))*130.)+.25*exp(-(1.-dot(sp,dd))*26.);}
   c+=vec3(1.,.52,.66)*cr;c+=mix(vec3(.4,.55,1.),vec3(1.,.5,.75),q.x*.5+.5)*fr*1.1;al=1.;
  }
  al*=smoothstep(1.,.985,d);
 }
 vec3 gl=vec3(0.);float ga=0.;
 if(M>.5&&M<1.5){float an=atan(u.y,u.x);vec3 t=mix(vec3(.30,.48,1.),vec3(1.,.32,.64),smoothstep(-.9,.9,u.x));float a1=abs(r-.76),a2=abs(r-.70),a3=abs(r-.90);
  float k=.010/(a1+.004)*.55+.004/(a2+.003)*.4*(.5+.5*sin(an*2.+T*.5));k+=smoothstep(.006,.0,a3)*step(.5,fract(an*19.1))*.35;k+=exp(-a1*11.)*.42;k*=smoothstep(1.,.86,r);gl=t*k;ga=clamp(k,0.,1.);}
 if(M>1.5){vec2 w=ro(.30)*u;float e=length(w*vec2(1.,4.6));float a1=abs(e-.86);float k=.012/(a1+.008)+.25*exp(-a1*16.);float fro=step(0.,-w.y);k*=mix(step(1.,d),1.,fro);float sp=.6+.4*sin(atan(w.y*4.6,w.x)*1.-T*.6);k*=sp;k*=smoothstep(1.,.9,r);gl=mix(vec3(.62,.70,1.),vec3(1.,.72,.86),u.x*.5+.5)*k;ga=clamp(k,0.,1.);
  float hz=exp(-max(r-rad,0.)*7.)*.20*step(1.,d)*smoothstep(1.,.8,r);gl+=vec3(.55,.5,1.)*hz;ga=max(ga,hz);}
 c=c*al+gl;al=clamp(max(al,ga),0.,1.);gl_FragColor=vec4(min(c,vec3(al)),al);}`;

  // Fingertip clip, ray-marched
  const POD = NOISE + `
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sm(float a,float b,float k){float t=max(k-abs(a-b),0.)/k;return max(a,b)+t*t*k*.25;}
float cap(vec3 p){p.x-=clamp(p.x,-.35,2.);return length(p*vec3(1.,1.12,.92))-.385;}
vec2 map(vec3 p){vec3 q=p;float bend=.10*q.x*q.x;q.y+=bend;float open=.10*smoothstep(-.9,1.2,q.x);
 float up=bx(q-vec3(0.,.02+open,0.),vec3(1.12,.66,.70),.56);float dn=bx(q-vec3(0.,-.02-open*.6,0.),vec3(1.12,.60,.70),.52);
 up=sm(up,-(q.y-open*.4-.022),.05);dn=sm(dn,(q.y-open*.4+.022),.05);float sh=min(up,dn);float ch=cap(q-vec3(0.,open*.3,0.));sh=sm(sh,-ch,.10);
 vec2 res=vec2(sh,1.);float li=bx(q-vec3(-.02,open*.4,0.),vec3(1.00,.06,.575),.055);li=max(li,-(ch-.03));if(li<res.x)res=vec2(li,2.);
 float pad=max(abs(ch-.035)-.02,bx(q,vec3(.98,.5,.6),.4));if(pad<res.x)res=vec2(pad,2.5);
 vec3 c=p-vec3(0.,-.98,0.);float cy=max(length(c.xz)-1.42,abs(c.y)-.10)-.04;if(cy<res.x)res=vec2(cy,3.);float rg=length(vec2(length(c.xz)-1.30,c.y-.14))-.014;if(rg<res.x)res=vec2(rg,4.);return res;}
vec3 nor(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}
vec3 env(vec3 d){vec3 c=mix(vec3(.50,.56,.72),vec3(.93,.95,1.),smoothstep(-.6,.8,d.y));c=mix(c,vec3(1.,.74,.82),smoothstep(.2,1.,-d.x)*.65);c=mix(c,vec3(.66,.80,1.),smoothstep(.3,1.,d.x)*.6);c+=smoothstep(.80,.90,dot(d,normalize(vec3(-.4,.85,.35))))*.75;c+=smoothstep(.08,.0,abs(d.x-.55))*smoothstep(-.1,.4,d.y)*.45;return c;}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y);float a=-.72+Y.x+.10*sin(T*.35),b=-.30-Y.y;vec3 ro_=vec3(0.,0.,7.2),rd=normalize(vec3(u*.285,-1.));
 ro_.yz*=ro(b);rd.yz*=ro(b);ro_.xz*=ro(a);rd.xz*=ro(a);ro_.y-=.30;float t=4.5;vec2 m;float hit=0.,glow=0.;
 for(int i=0;i<90;i++){m=map(ro_+rd*t);if(m.y>1.5&&m.y<3.)glow+=.012/(1.+m.x*m.x*90.);if(m.x<.0016){hit=1.;break;}t+=m.x*.75;if(t>11.)break;}
 float pu=.82+.18*sin(T*1.1);vec4 o=vec4(0.);
 if(hit>.5){vec3 p=ro_+rd*t,nn=nor(p),rf=reflect(rd,nn);float fr=pow(1.-max(dot(nn,-rd),0.),4.);float ao=clamp(map(p+nn*.14).x/.14,0.,1.)*.6+.4;vec3 L=normalize(vec3(-.4,.85,.35));
  float sh=1.,tt=.04;for(int i=0;i<18;i++){float q=map(p+L*tt).x;sh=min(sh,9.*q/tt);tt+=clamp(q,.03,.2);if(sh<.02||tt>3.)break;}sh=clamp(sh,0.,1.);float df=max(dot(nn,L),0.)*sh;vec3 c;
  if(m.y<1.5){c=mix(vec3(.62,.66,.80),vec3(1.),df*.75+.25*nn.y+.2)*ao*.92;c=mix(c,env(rf),.16+.6*fr);float ch=cap(p-vec3(0.,-.1*p.x*p.x,0.));c+=vec3(1.,.30,.30)*exp(-max(ch,0.)*9.)*.55*pu;vec3 q=p;q.y+=.10*q.x*q.x;c+=vec3(1.,.32,.34)*exp(-abs(q.y-.04)*16.)*.35*pu;}
  else if(m.y<3.-.2){c=vec3(1.,.36,.36)*(.95+.35*pu)+vec3(.30,.16,.12)*max(nn.z,0.);}
  else if(m.y<3.5){c=mix(vec3(.60,.64,.80),vec3(.95,.95,1.),df*.7+.25)*ao;c=mix(c,env(rf),.22+.5*fr);c+=vec3(1.,.35,.36)*exp(-length(p.xz)*1.6)*.28*pu;}
  else c=vec3(1.,.42,.42)*1.15;
  c=c/(1.+max(c-.92,0.)*.7);o=vec4(c,1.);}
 o.rgb+=vec3(1.,.32,.34)*glow*.35*pu;o.a=max(o.a,min(glow*.35,1.));float v=smoothstep(1.,.93,length(u));o*=v;gl_FragColor=o;}`;

  function gl(cv, frag, mode, opt = {}) {
    const g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
    if (!g) { cv.parentElement.classList.add('no-gl'); return; }
    const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o)); return o; };
    const p = g.createProgram(); g.attachShader(p, mk(g.VERTEX_SHADER, VS)); g.attachShader(p, mk(g.FRAGMENT_SHADER, frag)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { cv.parentElement.classList.add('no-gl'); return; }
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
    const U = k => g.getUniformLocation(p, k), px = opt.px || 640; cv.width = cv.height = px; g.viewport(0, 0, px, px);
    let y = [0, 0], vis = true, last = 0; const t0 = performance.now();
    const draw = t => { g.uniform2f(U('R'), px, px); g.uniform1f(U('T'), t); g.uniform2f(U('Y'), y[0], y[1]); if (mode != null) g.uniform1f(U('M'), mode); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); };
    if (opt.drag) {
      let d = null; cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
      cv.addEventListener('pointerdown', e => { d = [e.clientX, e.clientY, ...y]; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!d) return; y = [d[2] + (e.clientX - d[0]) * .009, Math.max(-.35, Math.min(.5, d[3] + (e.clientY - d[1]) * .005))]; if (still) draw(1.4); });
      cv.addEventListener('pointerup', () => d = null);
      cv.tabIndex = 0; cv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') y[0] -= .2; else if (e.key === 'ArrowRight') y[0] += .2; else return; e.preventDefault(); if (still) draw(1.4); });
    }
    draw(1.4); if (still) return;
    new IntersectionObserver(e => vis = e[0].isIntersecting).observe(cv);
    const loop = t => { if (!cv.isConnected) { g.getExtension('WEBGL_lose_context')?.loseContext(); return; } if (vis && !document.hidden && !cv.closest('.has-img') && t - last > 32) { last = t; draw(1.4 + (t - t0) / 1000); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  return { slot, mountains, orb: (cv, m, o) => gl(cv, ORB, m, o), pod: (cv, o) => gl(cv, POD, null, { drag: true, ...o }), still };
})();
