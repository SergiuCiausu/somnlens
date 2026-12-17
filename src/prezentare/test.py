"""Opens every slide, saves pictures to .shots/prezentare and looks for cut text.   python src/prezentare/test.py"""
import pathlib
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).parents[2]; O=R/'.shots/prezentare'; O.mkdir(parents=True,exist_ok=True); U=(R/'prezentare.html').as_uri(); errs=[]; bad=0
def t(n,ok,x=''):
    global bad; bad+=not ok; print('PASS' if ok else 'FAIL',n,x)
OUT="""()=>{const b=stage.getBoundingClientRect(),o=[];document.querySelectorAll('.s.on h1,.s.on h2,.s.on p,.s.on dt,.s.on dd,.s.on b,.s.on figcaption,.s.on text').forEach(e=>{const r=e.getBoundingClientRect();if(r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1||e.scrollWidth>e.clientWidth+3&&e.clientWidth)o.push(e.textContent.slice(0,40))});const s=document.querySelector('.s.on .src')?.getBoundingClientRect();if(s)document.querySelectorAll('.s.on :is(h1,h2,.lead,figcaption,dd,b,text,.open)').forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom>s.top&&r.left<s.right)o.push('over source: '+e.textContent.slice(0,40))});return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist'])
    for w,h in [(1920,1080),(1366,768),(1024,768)]:
        c=b.new_context(viewport={'width':w,'height':h},offline=True); g=c.new_page(); g.set_default_timeout(60000); g.on('pageerror',lambda e:errs.append(str(e))); g.goto(U); g.wait_for_timeout(5000); film=(R/'video.mp4').exists(); n=g.evaluate("document.querySelectorAll('.s').length")-(not film)
        for i in range(n):
            g.wait_for_timeout(6000 if w==1920 else 2500); t(f'{w} slide {i}',g.text_content('#count')==f'{i} / {n-1}' and not g.evaluate(OUT),str(g.evaluate(OUT))); g.screenshot(path=O/f'{w}-{i}.png',timeout=120000); g.keyboard.press('PageDown')
        g.wait_for_timeout(300); t('stays on the last slide',g.inner_text('#count')==f'{n-1} / {n-1}')
        g.keyboard.press('Enter'); g.wait_for_url('**/ecrane.html'); g.wait_for_timeout(2500); g.screenshot(path=O/f'{w}-ecrane.png',timeout=120000)
        t(f'{w} devices: everything fits, pictures load',g.evaluate("(()=>{const b=stage.getBoundingClientRect();return [...document.querySelectorAll('figure,figcaption,h1,.open,.src')].every(e=>{const r=e.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1})&&[...document.querySelectorAll('figure')].every(e=>e.getBoundingClientRect().top>document.querySelector('h1').getBoundingClientRect().bottom||e.getBoundingClientRect().left>document.querySelector('h1').getBoundingClientRect().right)&&[...document.images].every(i=>i.naturalWidth>700)})()"))
        with c.expect_page() as q: g.click('.open')
        q.value.wait_for_function("document.body.dataset.ready==='1'",timeout=60000); t('the button opens the app itself',q.value.evaluate("!document.querySelector('#app').hidden&&location.hash==='#jurnal'")); q.value.close()
        g.keyboard.press('ArrowLeft'); g.wait_for_url('**/prezentare.html*'); g.wait_for_timeout(2500); t('back lands on the last slide',g.inner_text('#count')==f'{n-1} / {n-1}')
        g.keyboard.press('n'); g.wait_for_timeout(400); t('notes open',g.is_visible('#notes') and 'Enter' in g.inner_text('#notes')); g.keyboard.press('n'); g.keyboard.press('PageUp'); t('PageUp goes back',g.inner_text('#count')==f'{n-2} / {n-1}'); c.close()
    b.close()
t('no script errors',not errs,str(errs)); print('FAILED' if bad else 'ALL PASS',bad)
