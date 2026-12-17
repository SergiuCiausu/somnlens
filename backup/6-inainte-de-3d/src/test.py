from playwright.sync_api import sync_playwright
from PIL import Image
import io
B='file:///D:/healthon/'; D=['1-dashboard-relief','2-dashboard-nocturn','3-dashboard-pod']; P=['noaptea','pozitii','tendinte','asistent','rapoarte','jurnal','risc','dispozitiv']
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page(w,h):
        c=b.new_context(viewport={'width':w,'height':h}); g=c.new_page()
        g.on('pageerror',lambda e:print('PAGEERR',e)); g.on('console',lambda m:print('ERR',m.text[:200]) if m.type=='error' and 'FILE_NOT_FOUND' not in m.text else None); return g
    for i,d in enumerate(D):   # every page, desktop montage
        g=page(1440,900); ims=[]
        for q in P:
            g.goto(f'{B}{d}.html?still#{q}'); g.wait_for_timeout(350); ims.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((720,450)))
            o=g.evaluate('document.documentElement.scrollWidth-innerWidth'); 
            if o>0: print('OVERFLOW',d,q,o)
        m=Image.new('RGB',(1450,1830)); [m.paste(x,((k%2)*730,(k//2)*460)) for k,x in enumerate(ims)]; m.save(f'.shots/pages{i+1}.png')
    ims=[]                     # phones
    for d in D+['4-landing-zi','5-landing-noapte']:
        g=page(375,812)
        for q in (['azi']+P if d in D else ['']):
            g.goto(f'{B}{d}.html?still#{q}'); g.wait_for_timeout(350); o=g.evaluate('document.documentElement.scrollWidth-innerWidth')
            if o>0: print('OVERFLOW-M',d,q,o,g.evaluate("[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,4).map(e=>e.tagName+'.'+e.className)"))
            if q in('azi','','noaptea') : ims.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB'))
    m=Image.new('RGB',(385*4,822*2)); [m.paste(x,((k%4)*385,(k//4)*822)) for k,x in enumerate(ims)]; m.save('.shots/phones.png')
    g=page(1440,900); U=B+D[0]+'.html?still'; T=lambda n,ok:print('PASS' if ok else 'FAIL',n)
    g.goto(U+'#noaptea'); g.click('[data-e]'); T('event zoom + inspector',g.locator('[data-x] .chk li').count()==3 and g.locator('[data-all]').is_visible()); g.screenshot(path='.shots/event.png'); g.click('[data-all]'); g.click('.seg button >> nth=0'); T('switch night','54' in g.inner_text('.head'))
    g.hover('.hit'); T('tooltip','SpO' in g.inner_text('.tip'))
    g.goto(U+'#pozitii'); g.click('[data-s="17"]'); T('slider at night B mix = 6','6/h' in g.inner_text('.res').replace('\n','')); g.locator('.lab input').fill('0'); T('slider 0% = side rates','4,2' in g.inner_text('.res'))
    g.goto(U+'#asistent'); T('first answer card',g.locator('.gen').count()==1); g.fill('.ask input','Am apnee?'); g.press('.ask input','Enter'); T('refuses diagnosis','diagnosticul îl pune medicul' in g.inner_text('.log')); g.fill('.ask input','adorm la volan'); g.press('.ask input','Enter'); T('red flag','Nu conduce' in g.inner_text('.log'))
    g.click('text=Pregătește raportul'); T('asks before acting',g.locator('[data-ok]').count()==1); g.click('[data-ok]'); g.wait_for_timeout(200); T('confirm opens report',g.url.endswith('#rapoarte'))
    g.evaluate("(()=>{const d=document.createElement('div');document.body.append(d);renderCard({card:'TrendChart',props:{days:'x'}},d);window.bad=d.innerText})()"); T('bad JSON is rejected','days' in g.evaluate('bad'))
    g.goto(U+'#risc'); n=g.inner_text('.big'); g.click('.sw >> nth=2'); T('risk score updates',g.inner_text('.big')!=n)
    g.goto(U+'#jurnal'); g.click('label.chip >> nth=0'); g.click('form .pri'); g.reload(); T('journal persists','16 dec.' in g.inner_text('#view'))
    g=page(1440,900); g.goto(B+D[2]+'.html'); x=g.inner_text('.play time'); g.click('.play .btn'); g.wait_for_timeout(1500); T('night replay runs',g.inner_text('.play time')!=x); g.locator('.dl input').fill('100'); T('dial drives reading','15' in g.inner_text('.word'))
    g=page(1440,900); g.goto(B+D[0]+'.html#rapoarte'); g.wait_for_timeout(300); open('.shots/r.pdf','wb').write(g.pdf(format='A4',print_background=True)); import re; T('report prints on 1 page',len(re.findall(rb'/Type\s*/Page[^s]',open('.shots/r.pdf','rb').read()))==1)
    b.close()
