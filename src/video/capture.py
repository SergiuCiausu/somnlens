"""Pictures of the built app and the 3D opening, for the trailer.  python src/video/capture.py [app] [figure]
The figure runs on real time, so its clock is replaced and moved one frame at a time."""
import base64,io,json,pathlib,sys
from PIL import Image
from playwright.sync_api import sync_playwright
V=pathlib.Path(__file__).parent; R=V.parent.parent; P=V/'public'; P.mkdir(exist_ok=True); APP=(R/'6-somnlens.html').as_uri()
GPU=dict(args=['--ignore-gpu-blocklist'],channel='chromium'); what=sys.argv[1:] or ['app','somn','figure']
# Every number in the trailer is read from the app's own calculation.
DATA="""(()=>{const T=tnd(30),p=T.pts,a=p[0],b=p[p.length-1],n=S.cur,l=[...n.events].sort((x,y)=>x.min-y.min)[0];return {
 hi:Math.ceil(Math.max(...p.flatMap(x=>[x.obs||0,x.adj||0]))/4)*4, first:a.n.short, last:b.n.short, pts:p.map(x=>({day:x.day,obs:x.obs,adj:x.adj,share:x.share})),
 text:{o0:f(a.obs),o1:f(b.obs),a0:f(a.adj),a1:f(b.adj),s0:Math.round(a.share*100)+'%',s1:Math.round(b.share*100)+'%',low:Math.round(l.min)+'%'}}})()"""
def app(p):
    for n in ['ZalandoSans','ZalandoSansExpanded']: (P/(n+'.woff')).write_bytes(base64.b64decode((R/f'src/.fontcache/{n}.b64').read_text()))
    b=p.chromium.launch(**GPU)
    def open_(w,h,s,m=False,at='?demo#jurnal'):
        g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=s,reduced_motion='reduce',has_touch=m,is_mobile=m); g.goto(APP+at); g.wait_for_timeout(2500); return g
    def go(g,k): g.evaluate(f"nav('{k}',true)"); g.wait_for_timeout(1200)
    g=open_(1440,810,3); g.screenshot(path=P/'jurnal.png')
    json.dump(g.evaluate(DATA),open(V/'data.json','w',encoding='utf8'),ensure_ascii=False)
    g.evaluate("[...document.querySelectorAll('svg')].filter(s=>{const r=s.getBoundingClientRect();return r.width>500&&r.y<810}).forEach(s=>s.style.visibility='hidden')"); g.screenshot(path=P/'jurnal-gol.png')
    go(g,'pozitii')
    for k,t in enumerate(['4–5 min','16 min']):   # the two cards
        r=g.evaluate("t=>{let e=[...document.querySelectorAll('*')].filter(x=>x.textContent.includes(t)&&x.getBoundingClientRect().width>0).pop();while(e.getBoundingClientRect().height<200)e=e.parentElement;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}",t); print(t,r); g.screenshot(path=P/f'card-{k}.png',clip=r)
    go(g,'rapoarte'); g.screenshot(path=P/'raport.png')
    g=open_(390,844,3,True,'?demo#asistent'); g.screenshot(path=P/'asistent-1.png'); g.locator('button:visible',has_text='Chiar dorm mai bine?').first.click(); g.wait_for_timeout(3000); g.screenshot(path=P/'asistent-2.png')
    go(g,'jurnal'); g.screenshot(path=P/'jurnal-mobil.png')
    # The landing page's sky and mountains, without its text and figure.
    g=open_(1440,810,2.6667,at='?demo'); g.add_style_tag(content='#land .top,#land .hero .w,#land .slp3,#land .orb,#land .tale{visibility:hidden!important}'); g.wait_for_timeout(600); g.screenshot(path=P/'cer.png')
    (P/'logo.svg').write_text(g.evaluate("document.querySelector('[data-logo] svg')?.outerHTML||''"),encoding='utf8')
    b.close()
CLOCK="let T=0,q=[],id=0;performance.now=()=>T;window.requestAnimationFrame=f=>(q.push([++id,f]),id);window.cancelAnimationFrame=i=>{q=q.filter(x=>x[0]!==i)};window.step=ms=>{T+=ms;const r=q;q=[];r.forEach(x=>x[1](T))}"
def figure(p,n=330):
    O=P/'figura'; O.mkdir(exist_ok=True); src=(R/'src/v6/sleep3d.js').read_text(encoding='utf8'); assert '1.05e6' in src
    src=src.replace('1.05e6','4e6')   # the page limits the sharpness for slow computers, the trailer doesn't need that
    b=p.chromium.launch(**GPU); g=b.new_page(viewport={'width':1600,'height':900},device_scale_factor=1); g.on('pageerror',lambda e:print('ERR',e))
    g.set_content('<body style="margin:0;background:transparent"><div id=x style="width:1600px;height:900px"></div>'); g.evaluate(CLOCK); g.add_script_tag(content=src+';window.Sleep3D=Sleep3D')
    # One second of the film = 10 seconds of the list: a drop at 1 s, the turn at 2.3 s.
    g.evaluate("window.api=Sleep3D.mount(document.getElementById('x'),{positions:[{p:'spate',from:0,to:23},{p:'stânga',from:23,to:100}],duration:100,start:0,drops:[10],play:10})"); g.wait_for_timeout(500)
    for i in range(n):
        g.evaluate('step(1000/60)'); Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(O/f'{i:03}.webp',quality=90,method=3)
    print(n,'frames'); b.close()
# The Somn page: the wheel turns from 07:00 to 07:30 (60 pictures), then the night clock runs (150 pictures, 30 a second). The page thinks it is 23:00.
def somn(p):
    O=P/'somn'; O.mkdir(exist_ok=True); b=p.chromium.launch(**GPU); g=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2.5,has_touch=True,is_mobile=True); g.on('pageerror',lambda e:print('ERR',e))
    g.add_init_script("{const R=Date,d=new R(2026,11,17,23,0,5)-R.now();window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+d)}static now(){return R.now()+d}}}")
    g.goto(APP+'?demo#somn'); g.wait_for_timeout(2500); n=0
    def snap():
        nonlocal n; g.screenshot(path=O/f'{n:03}.jpg',type='jpeg',quality=93); n+=1
    g.evaluate("window.W=document.querySelector('[data-wm] .wl');W.style.scrollSnapType='none';window.W0=W.scrollTop")
    for i in range(60):
        k=i/59; k=k*k*(3-2*k); g.evaluate("y=>new Promise(r=>{W.scrollTo({top:W0+y,behavior:'instant'});requestAnimationFrame(()=>requestAnimationFrame(r))})",k*6*64); snap()
    print(g.locator('#app [data-t], [data-t]').first.inner_text().replace('\n',' / '))
    g.locator('[data-begin]').click(); g.wait_for_timeout(5000)
    g.evaluate("()=>{for(let i=1;i<5000;i++)clearInterval(i);let q=[],T=performance.now();window.requestAnimationFrame=f=>q.push(f);window.step=ms=>{T+=ms;const r=q;q=[];r.forEach(x=>x(T))}}"); g.wait_for_timeout(200)
    for i in range(150): g.evaluate('step(41)'); snap()   # the page redraws the threads of light every 41 ms
    print(n,'frames'); b.close()
with sync_playwright() as p:
    for w in what: globals()[w](p)
