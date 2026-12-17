"""Browser checks for version 6, with the network off.  python src/test6.py [6b-test.html | 6c-poveste.html | 6d-aplicatia.html]
   The four files share the app and differ in the landing page, so a few landing checks depend on LAY."""
import json,pathlib,subprocess,sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).parent.parent; FILE=sys.argv[1] if len(sys.argv)>1 else '6-somnlens.html'; N=FILE.split('-')[0]; LAY={'6':'6c','6a':'6'}.get(N,N); U=(R/FILE).as_uri(); O=R/'.shots'/('' if N=='6' else N); O.mkdir(parents=True,exist_ok=True); bad=0; errs=[]
def t(n,ok,x=''):
    global bad; bad+=not ok; print('PASS' if ok else 'FAIL',n,x)
PG=['azi','sumar','noaptea','nopti','pozitii','tendinte','asistent','rapoarte','jurnal','risc','dispozitiv','inregistrare','start']
TXT="document.querySelector('#app').innerText"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def ctx(w=1440,h=900,**k):
        c=b.new_context(viewport={'width':w,'height':h},offline=True,accept_downloads=True,**k); g=c.new_page(); g.set_default_timeout(15000)
        # every load waits until the stored nights are read: a busy computer needs longer than a fixed pause
        ready=lambda:g.wait_for_function("document.body.dataset.ready==='1'",timeout=60000); r0,g0,s0=g.reload,g.goto,g.screenshot; g.screenshot=lambda *a,**k:s0(*a,**{'timeout':90000,**k}); g.reload=lambda *a,**k:(r0(*a,**k),ready())[0]; g.goto=lambda *a,**k:(g0(*a,**k),ready())[0]
        g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_FILE_NOT_FOUND' not in m.text else None); return c,g
    go=lambda g,k:(g.evaluate(f"nav('{k}',true)"),g.wait_for_timeout(250))
    over=lambda g:g.evaluate('document.documentElement.scrollWidth')-g.viewport_size['width']
    # first run, stored nights, reload
    c,g=ctx(); g.goto(U); g.wait_for_timeout(1800); t('opens on the landing page',g.is_visible('#land h1'))
    if LAY!='6c': g.click('.pick [data-n=b]'); g.wait_for_timeout(700); t('guess is answered','mai des' in g.inner_text('.say') and g.is_visible('.rev .card'))
    else: t('story: chapters carry the real numbers',[x.replace('\n','') for x in g.locator('.num').all_inner_texts()]==['9→6','67%→17%','9→11,4'],str(g.locator('.num').all_inner_texts()))
    t('landing: one h1, every slot filled',g.locator('#land h1').count()==1 and g.evaluate("[...document.querySelectorAll('#land [data-v],#land [data-t],#land [data-l],#land [data-g],#land [data-r],#land [data-c],#land [data-cols]')].every(e=>e.childNodes.length&&!/undefined|NaN/.test(e.textContent))"))
    if N=='6':
        x=g.inner_text('#pret'); t('price: both targets, marked as not for sale',all(k in x for k in ['499 lei','149 lei','Prețuri țintă','nu se vinde încă']),x[:80])
        g.click('.top a[href="#pret"]'); [g.wait_for_timeout(500) for _ in range(30) if g.locator('#pret h2').bounding_box()['y']>400]; y=g.locator('#pret h2').bounding_box()['y']; t('price: header link reaches it',60<y<400,str(y))
    if LAY=='6d':
        g.click('#tab-3'); t('tabs: a click shows the screen',g.is_visible('#scr-3') and not g.is_visible('#scr-1')); g.keyboard.press('ArrowDown'); t('tabs: arrow keys move on',g.is_visible('#scr-4') and g.evaluate('document.activeElement.id')=='tab-4'); t('tabs: all pictures load',g.evaluate("[...document.querySelectorAll('#land img')].filter(i=>!i.classList.contains('slot-img')).every(i=>i.naturalWidth===750)"))
    elif N!='6': t('graph: skipped night is linked and named','8 dec.: semnal slab' in g.evaluate("document.querySelector('#land [data-t]').textContent") and g.evaluate("[...document.querySelectorAll('#land [data-t] .br')].every(p=>p.getAttribute('d').length>10)")); t('graph: last date is the last night',g.evaluate("(()=>{const x=[...document.querySelectorAll('#land [data-t] .recharts-cartesian-axis-tick-label text, #land [data-t] text.recharts-cartesian-axis-tick-label, #land [data-t] .recharts-cartesian-axis-tick-label, #land [data-story] text.t3')].map(e=>e.textContent);return x.includes('15 dec.')&&!x.includes('8 dec.')||x.includes('2 dec.')})()"))
    g.evaluate("scrollTo({top:0,behavior:'instant'})"); g.wait_for_timeout(200)
    g.click('.hero [data-open]'); g.wait_for_timeout(120); t('sphere flies, app already usable',g.locator('.fly').count()==1 and g.is_visible('[data-nx]')); g.screenshot(path=O/'fly.png'); g.wait_for_timeout(1600); t('transition ends, first run opens',g.locator('.fly').count()==0 and 'Ce face' in g.inner_text('#view h1'))
    go(g,'noaptea'); t('app waits for the first run',g.evaluate('location.hash')=='#start')
    g.click('[data-nx]'); g.click('[data-sk]'); g.screenshot(path=O/'start3.png'); t('questionnaire can be skipped',g.evaluate('S.risk')is None)
    g.click('[data-bk]'); g.click('.sw >> nth=0'); g.click('[data-nx]'); t('questionnaire is saved',g.evaluate('S.risk[0]')==1)
    with g.expect_file_chooser(): g.click('[data-x=import]')
    g.wait_for_timeout(300); t('0 nights: empty state','prima noapte' in g.inner_text('#view h1'))
    for k in PG[:-1]: go(g,k); t('0 nights: '+k,g.evaluate(TXT+'.length')>60 and 'undefined' not in g.evaluate(TXT) and 'NaN' not in g.evaluate(TXT))
    files={}; js=lambda s:subprocess.run(['node','-e',"const C=require('./src/v6/core.js'),N=C.demo().map(C.analyse);"+s],cwd=R,capture_output=True,text=True,encoding='utf8').stdout
    def imp(name,text,accept=True):
        f=O/name; f.write_text(text,encoding='utf8',newline=''); 
        with g.expect_file_chooser() as fc: go(g,'nopti'); g.click('[data-import] >> nth=0')
        fc.value.set_files(str(f)); g.wait_for_selector('dialog[open]',timeout=60000); s=g.inner_text('dialog'); g.screenshot(path=O/'import.png') if accept else None; g.click('dialog .pri'); g.wait_for_timeout(500); return s
    A=js('process.stdout.write(C.toCSV(N[0]))'); B=js('process.stdout.write(C.toCSV(N[13]))'); G=js('process.stdout.write(C.toCSV(N[6]))')
    s=imp('a.csv',A); t('import: good file','54' in s and g.evaluate('S.mine.length')==1)
    for k in PG[:-1]: go(g,k); t('1 night: '+k,'undefined' not in g.evaluate(TXT) and 'NaN' not in g.evaluate(TXT)); 
    go(g,'azi'); g.screenshot(path=O/'one.png'); t('1 night: no claim of change','reperul' in g.inner_text('#view .fnd h2'))
    t('import: same night refused','interval' in (imp('a2.csv',A),g.inner_text('dialog'))[1]); g.click('dialog .pri')
    for n,x in [('empty.csv',''),('words.csv','salut\nce\nfaci\nbine'),('wrong.csv','a,b\n1,2\n3,4')]: s=imp(n,x,False); t('import: '+n+' explained','nu a putut' in s,s.split('\n')[2][:70])
    imp('b.csv',B); go(g,'azi'); h=g.inner_text('#view .fnd h2'); t('2 nights: cautious headline','prea devreme' in h,h); t('2 nights: right numbers','11,4' in g.inner_text('#view .fnd') and '27%' in g.inner_text('#view .fnd'))
    s=imp('g.csv',G); t('import: gappy file has no score','fără scor' in s); t('import: gap is drawn','contact slab' in g.inner_html('#view [data-l]')); g.screenshot(path=O/'gap.png')
    raw=js("const o=[];for(const l of C.board(N[13],0,1500))o.push(l);process.stdout.write(o.join('\\n'))"); s=imp('raw.csv',raw); t('import: raw board lines','semnal brut' in s,s.split('\n')[3] if len(s.split('\n'))>3 else '')
    go(g,'pozitii'); g.wait_for_timeout(200); t('positions: few nights, no change block','Din 2 nopți' in g.inner_text('#view') and 'Ai nevoie de 10 nopți cu semnal bun. Ai 2.' in g.inner_text('#view'),g.inner_text('#view .head')); g.evaluate("window.__m=S.mine;S.mine=S.mine.filter(n=>n.hours.spate<1.5&&n.scored);nav('pozitii',true)"); g.wait_for_timeout(250); t('positions: too little data gives no number','Încă nu știm' in g.inner_text('#view h1') and 'Prea puține date' in g.inner_text('#view') and 'de 3' not in g.inner_text('#view h1'),g.inner_text('#view h1')); g.evaluate("S.mine=window.__m;nav('pozitii',true)"); g.wait_for_timeout(250); g.click('[data-two] summary'); g.wait_for_timeout(300); t('positions: refuses thin data with a reason','nu se pot compara' in g.inner_text('[data-two] [data-p]'),g.inner_text('[data-two] [data-p] p'))
    go(g,'nopti'); g.click('.mn summary >> nth=0'); g.wait_for_timeout(150); g.screenshot(path=O/'nopti.png'); g.click('[data-ren] >> nth=0'); g.fill('dialog input','<b>Test</b>'); g.click('dialog .pri'); g.wait_for_timeout(300); t('rename, shown as plain text','<b>Test</b>' in g.inner_text('.nl'))
    with g.expect_download() as d: g.click('.mn summary >> nth=0'); g.click('[data-csv] >> nth=0')
    t('export one night',d.value.suggested_filename.endswith('.csv'))
    g.click('.mn summary >> nth=0') if not g.evaluate("document.querySelector('.mn').open") else None; g.click('[data-del] >> nth=0'); g.click('dialog .btn:not(.pri)'); g.wait_for_timeout(200); t('delete can be cancelled',g.evaluate('S.mine.length')==4)
    g.click('.mn summary >> nth=0') if not g.evaluate("document.querySelector('.mn').open") else None; g.click('[data-del] >> nth=0'); g.click('dialog .pri'); g.wait_for_timeout(400); t('delete asks, then deletes',g.evaluate('S.mine.length')==3)
    go(g,'jurnal'); g.click('#view .chip >> nth=0'); g.click('form .pri'); g.wait_for_timeout(300); g.reload(); g.wait_for_timeout(1500); t('nights and journal survive a reload',g.evaluate('S.mine.length')==3 and g.evaluate('Object.keys(S.jr).length')==1)
    # autosaved recording is recovered
    g.evaluate("DB.put({...raw(S.mine[0]),id:'cut',start:Date.parse('2026-12-05T22:00'),open:true})"); g.reload(); g.wait_for_timeout(900); t('interrupted recording is recovered',g.evaluate("S.mine.some(n=>n.id==='cut')") and 'recuperat' in g.inner_text('.toast'))
    go(g,'nopti'); g.click('[data-wipe]'); g.click('dialog .pri'); g.wait_for_timeout(500); g.reload(); g.wait_for_timeout(900); t('delete everything',g.evaluate('S.mine.length')==0 and g.evaluate('S.risk')is None); c.close()
    # a real serial port stand-in
    c,g=ctx(); g.add_init_script("""Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>{let ctl;window.__send=s=>ctl.enqueue(new TextEncoder().encode(s));window.__cut=()=>ctl.error(new Error('lost'));const port={open:async()=>{port.readable=new ReadableStream({start(c){ctl=c}})},close:async()=>{}};return port}}})""")
    g.goto(U+'?still#start'); g.wait_for_timeout(700); g.evaluate("S.seen=true;DB.set('seen',true)"); go(g,'inregistrare'); g.click('[data-con]'); g.wait_for_timeout(200)
    g.evaluate("window.__n=C1.analyse(C1.demo()[13]);window.__g=C1.board(__n,5000,21000);window.feed=k=>{let s='';while(k--)s+=__g.next().value+'\\r\\n';for(let i=0;i<s.length;i+=97)__send(s.slice(i,i+97))}; feed(700)"); g.wait_for_timeout(500)
    t('serial: contact found, split lines joined',g.is_enabled('[data-start]') and g.evaluate('Dev.proc.stats.bad')==0); g.screenshot(path=O/'ready.png'); g.click('[data-start]'); g.evaluate('feed(50*60*12)'); g.wait_for_timeout(1500); g.evaluate('Dev.save(true)'); g.wait_for_timeout(200); t('serial: recording shows live values','%' in g.inner_text('[data-o]'),g.inner_text('.lv').replace('\n',' '))
    g.evaluate('__cut()'); g.wait_for_timeout(500); t('serial: cable pulled, kept and explained','salvat' in g.inner_text('#view') and g.evaluate("DB.nights().then(n=>n.length)")==1,g.inner_text('#view .warn')); g.screenshot(path=O/'lost.png')
    rec=g.evaluate("DB.nights().then(n=>{const r=C1.analyse(n[0]);return [r.events.length,r.usable,r.n]})"); t('serial: saved night has drops',rec[0]>0,str(rec)); c.close()
    # Sumar, snoring and signal samples
    c,g=ctx(reduced_motion='reduce'); g.goto(U+'?demo#sumar'); g.wait_for_timeout(1500); s=g.inner_text('#view')
    t('summary: values of the last night',g.inner_text('[data-sleep]')=='6 h' and all(x in ' '.join(s.split()) for x in ('23:40','05:46','1 h 27 min','58 bpm','75 bpm','15 bpm','95,6%','96,7%','86,3%')),s[:500]); t('summary: 3D place is marked as not ready','Simulare 3D în pregătire' in s or g.locator('[data-3d].live').count()==1); t('summary: sound is called simulated','Sunet simulat. Prototipul nu are microfon.' in s)
    g.click('[data-seek] >> nth=1'); t('summary: timeline names the position',g.inner_text('[data-seg]').startswith('spate, 01:10'),g.inner_text('[data-seg]'))
    g.click('[data-o=demo-0]'); g.wait_for_timeout(300); t('summary: another night opens','2 decembrie' in g.inner_text('#view') and g.locator('[data-o=demo-0][aria-current]').count()==1)
    g.evaluate("S.pick('demo-13');nav('sumar',true)"); g.wait_for_timeout(300); g.locator('[data-at]').last.click(); g.wait_for_timeout(600); t('summary: lowest oxygen opens that moment',g.evaluate('document.body.dataset.page')=='noaptea' and '01:33' in g.inner_text('#view .card') and g.is_visible('text=Toată noaptea'))
    t('night: snoring is drawn and called simulated',g.locator('#view .snd rect').count()>50 and 'Sunet simulat' in g.inner_text('#view'))
    k=g.locator('[data-smp] option').count(); ok=[]
    for i in range(k): g.select_option('[data-smp] select',index=i); g.wait_for_timeout(120); ok.append(g.locator('[data-smp] svg path, [data-smp] svg rect').count()>2 and 'simulat' in g.inner_text('[data-src]'))
    t('samples: nine, all drawn and marked simulated',k==9 and all(ok),str(ok)); c.close()
    c,g=ctx(); g.goto(U+'#dispozitiv'); g.wait_for_timeout(1500); r=g.evaluate("(()=>{const o=C1.importJSON(JSON.stringify(Data.nights[0])).rec;const n=C1.analyse(o);return [n.events.length,n.name||o.name]})()"); t('json night: same drops, marked simulated',r==[54,'Noapte simulată'],str(r))
    c.close()
    # sleeper profile, snoring and quiet time
    c,g=ctx(reduced_motion='reduce'); g.goto(U+'?demo#azi'); g.wait_for_timeout(1200); s=' '.join(g.inner_text('.prow').split())
    t('profile: name, last night and the week',all(x in s for x in ('Pe stânga cu sforăit','1 h 27 min','2 h 15 min','4 h 5 min','sunet simulat')),s[:400]); t('profile: short enough to read at once',len(s.split())<60,str(len(s.split()))); t('profile: drawing and donut',g.locator('.prow .fig path').count()>5 and g.locator('.prow .recharts-pie-sector').count()==2)
    g.locator('.prow .dn').scroll_into_view_if_needed(); b0=g.locator('.prow .dn').bounding_box(); g.mouse.move(b0['x']+b0['width']/2+78,b0['y']+b0['height']/2-30); t('profile: donut names the part','Sforăit' in g.inner_text('.tip'),g.inner_text('.tip'))
    g.click('[data-profs]'); g.wait_for_timeout(300); x=g.inner_text('dialog'); t('profile: the reason is behind the button','76% din timp' in x and 'nu fără scăderi de oxigen' in x); t('profile: the list marks the current one',g.locator('.pt tbody tr').count()==6 and g.locator('.pt .me').count()==1); g.keyboard.press('Escape'); g.wait_for_timeout(300)
    g.click('.prow [data-go=nopti]'); g.wait_for_timeout(400); x=g.inner_text('#view'); t('history: opens with both charts and profiles',g.evaluate('location.hash')=='#nopti' and 'Pe spate sforăi la fel de mult' in x and x.count('cu sforăit')==14,str(x.count('cu sforăit')))
    r=g.locator('[data-hist] .hit').bounding_box(); g.mouse.click(r['x']+5,r['y']+60); g.wait_for_timeout(400); t('history: a column opens that night',g.evaluate('document.body.dataset.page')=='sumar' and '2 decembrie' in g.inner_text('#view .head')); t('summary: position and sound together','sforăit 78%' in g.locator('[data-ps]').text_content())
    c.close(); c,g=ctx(); g.goto(U+'?still#start'); g.wait_for_timeout(700); g.evaluate("(async()=>{S.seen=true;await DB.set('seen',true);for(const k of [0,1,2]){const {id,...q}=raw(S.demo?S.demo[k]:(S.demo=C1.demo().map(C1.analyse))[k]);await S.add({...q,snore:null,snoreIv:null,talk:null,source:'sensor'})}})()"); g.wait_for_timeout(1500)
    for k in ('azi','nopti','sumar','noaptea'): go(g,k); x=g.evaluate(TXT); t('no microphone, '+k+': said, not shown as silence',('nu este măsurat' in x or 'sunet nemăsurat' in x or 'Sforăitul lipsește' in x) and 'undefined' not in x and 'NaN' not in x and 'în liniște' not in x)
    go(g,'azi'); t('no microphone: position only',('Pe spate' in g.inner_text('.pid') and 'sunet nemăsurat' in g.inner_text('.pid')),g.inner_text('.pid')); go(g,'sumar'); t('sides unsure: said',"salvezi poziția pe stânga" in g.inner_text('#view')); c.close()
    # a 3D body simulation that works, and one that fails
    for nm,src in (('works',"window.S3={mount(e,o){window.__m=[o.positions.length,o.duration];e.innerHTML='<canvas></canvas>';return{seek(s){window.__s=s},destroy(){window.__d=1}}}}"),('fails',"window.S3={mount(){throw Error('no WebGL')}}")):
        c,g=ctx(); g.add_init_script(src); g.goto(U+'?demo#azi'); g.wait_for_timeout(1500); g.evaluate('void(Sleep3D.mount=S3.mount)'); go(g,'sumar')
        if nm=='works': g.click('[data-seek] >> nth=1'); go(g,'azi'); t('3D: mounted, follows the timeline, cleaned up',g.evaluate('[__m,__s,__d]')[1:]==[g.evaluate('S.cur.pos[1].from'),1] and g.evaluate('__m')==g.evaluate('[S.cur.pos.length,S.cur.n]'),str(g.evaluate('[__m,__s,__d]')))
        else: t('3D: a failure keeps the placeholder','nu pornește' in g.inner_text('[data-3d]'))
        c.close()
    if N!='6d': kb=(R/FILE).stat().st_size/1024; t('page is under 1.5 MB',kb<1536,f'{kb:.0f} KB')
    # demo set on every page, three widths, reduced motion
    for w,h in [(1440,900),(820,1100),(430,932),(375,812),(320,640)]:
        c,g=ctx(w,h,reduced_motion='reduce',**(dict(has_touch=True,is_mobile=True) if w<720 else {})); g.goto(U+'?demo'); g.wait_for_timeout(1500); ov=[over(g)]; g.screenshot(path=O/f'land-{w}.png',full_page=True)
        for k in PG:
            go(g,k); g.wait_for_timeout(350); x=g.evaluate(TXT); ov.append(over(g)); g.screenshot(path=O/f'{k}-{w}.png',full_page=True)
            if 'undefined' in x or 'NaN' in x: t(f'{w} {k} text',False)
        t(f'{w}px: no sideways scroll',max(ov)<=0,str(ov)); c.close()
    c,g=ctx(reduced_motion='reduce'); g.goto(U+'?demo'); g.wait_for_timeout(1200); g.click('.hero [data-open]'); g.wait_for_timeout(150); t('reduced motion: plain cut',g.locator('.fly').count()==0 and g.evaluate('location.hash')=='#azi'); t('14 nights: headline','nu mai bine' in g.inner_text('#view .fnd h2') and 'Noaptea de 15 decembrie' in g.inner_text('#view h1'))
    go(g,'noaptea'); g.click('[data-e] >> nth=0'); t('drop explained','puncte' in g.inner_text('[data-x]'))
    go(g,'pozitii'); v0=g.inner_text('#view'); t('positions: the answer comes first','de 3,5 ori mai des' in g.inner_text('#view h1') and 'Din 13 nopți' in v0); t('positions: minutes, sides and change',all(x in v0 for x in ('4–5 min','16 min','Noaptea de 8 decembrie nu intră','nu este o diferență clară','12,6','14,5','3,3','4,1','63%','28%'))); t('positions: two nights stay closed',not g.is_visible('[data-two] [data-p]')); g.click('[data-two] summary'); g.wait_for_timeout(400); bad0=[]
    for v in range(0,101,10): g.evaluate(f"(()=>{{const r=document.querySelector('[data-two] [data-p] input');r.value={v};r.oninput()}})()"); g.inner_text('#view .same>.big').startswith('+') or bad0.append(v)
    t('positions: second night worse at every mix',not bad0,str(bad0))
    go(g,'asistent')
    for q,w in [('Am apnee?','medicul'),('M-am trezit sufocându-mă','112'),('Chiar dorm mai bine?','11,4'),('Pe ce parte e mai rău?','3,5 ori'),('Cât face 2+2?','Nu am un răspuns'),('<img src=x onerror=alert(1)>','Nu am')]: g.fill('.ask input',q); g.press('.ask input','Enter'); g.wait_for_timeout(300); a=g.inner_text('.ai >> nth=-1'); t('assistant: '+q,w in a,a[:80].replace('\n',' '))
    g.fill('.ask input','Pregătește raportul'); g.press('.ask input','Enter'); g.wait_for_timeout(300); g.click('.ai >> nth=-1 >> [data-ok]'); g.wait_for_timeout(900); t('assistant: report opens after approval',g.evaluate('location.hash')=='#rapoarte' and 'simulate' in g.inner_text('#view .paper')); g.fill('textarea','<i>Sforăit</i>'); t('report: note is plain text','<i>Sforăit</i>' in g.inner_text('#view .paper')); g.pdf(path=O/'raport.pdf',format='A4',print_background=True); c.close()
    # phone: tabs, sheet, touch
    c,g=ctx(375,812,has_touch=True,is_mobile=True,device_scale_factor=2); g.goto(U+'?demo'); g.wait_for_timeout(1600); cd=c.new_cdp_session(g)
    tch=lambda k,x=0,y=0:cd.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[] if k in('touchEnd','touchCancel') else [{'x':x,'y':y}]})
    def drag(x,y,dx,dy,ms=300,n=10,end=True):
        tch('touchStart',x,y)
        for i in range(1,n+1): g.wait_for_timeout(ms//n); tch('touchMove',x+dx*i/n,y+dy*i/n)
        if end: tch('touchEnd')
    g.screenshot(path=O/'p-land.png'); LAY=='6' and t('phone: pictures sit inside the steps',g.locator('.story>ol>li .vz').count()==3 and g.locator('.pane .vz').count()==0)
    g.tap('.hero [data-open]'); g.wait_for_timeout(200); g.screenshot(path=O/'p-fly.png'); g.wait_for_timeout(1000); g.screenshot(path=O/'p-azi.png')
    t('phone: five tabs, no sidebar',g.locator('.tabs a:visible,.tabs button:visible').count()==5 and not g.is_visible('.side')); t('phone: theme colour by page',g.evaluate("(document.querySelector('meta[name=theme-color]').content)")=='#c3e1fb')
    g.tap('.tabs a[href="#pozitii"]'); g.wait_for_timeout(300); t('phone: tab opens the page',g.evaluate('document.body.dataset.page')=='pozitii'); g.screenshot(path=O/'p-pozitii.png')
    g.evaluate("document.querySelector('[data-two]').open=true"); g.wait_for_timeout(400)
    b1=g.locator('#view .lab .card').nth(0).bounding_box()['y']; b2=g.locator('#view .lab .card').nth(1).bounding_box()['y']; t('phone: verdict comes before the rates',b2<b1)
    mo=lambda:(g.tap('[data-more]'),g.wait_for_timeout(450)); opn=lambda:g.locator('dialog[open]').count()
    mo(); g.screenshot(path=O/'p-more.png'); bx=g.locator('dialog.sheet').bounding_box(); t('sheet: opens from the bottom edge',opn()==1 and abs(bx['y']+bx['height']-812)<2,str(bx))
    drag(187,bx['y']+14,0,60,500); g.wait_for_timeout(400); t('sheet: short slow drag springs back',opn()==1 and abs(g.locator('dialog.sheet').bounding_box()['y']-bx['y'])<2)
    tch('touchStart',187,bx['y']+14); g.wait_for_timeout(50); tch('touchMove',187,bx['y']+40); g.wait_for_timeout(50); tch('touchMove',187,bx['y']+94); g.wait_for_timeout(80); y=g.locator('dialog.sheet').bounding_box()['y']; t('sheet: follows the finger 1:1',abs(y-bx['y']-80)<2,str(y-bx['y'])); tch('touchMove',187,bx['y']-60); g.wait_for_timeout(80); up=bx['y']-g.locator('dialog.sheet').bounding_box()['y']; t('sheet: resists upwards',0<up<30,str(up)); g.wait_for_timeout(120); tch('touchEnd'); g.wait_for_timeout(350); t('sheet: still open after that',opn()==1)
    # Fixed timestamps, so a busy computer cannot turn the flick into a slow drag.
    import time; t0=time.time()
    for i,k in enumerate(['touchStart']+['touchMove']*5+['touchEnd']): cd.send('Input.dispatchTouchEvent',{'type':k,'timestamp':t0+i*.014,'touchPoints':[] if k=='touchEnd' else [{'x':187,'y':bx['y']+14+14*i}]})
    g.wait_for_timeout(80); g.screenshot(path=O/'p-flick.png'); t('sheet: a flick closes it',opn()==0); g.wait_for_timeout(350); t('sheet: cleaned up',g.locator('dialog').count()==0)
    mo(); drag(100,bx['y']+110,0,300,400); g.wait_for_timeout(400); t('sheet: long drag closes, no link is followed',opn()==0 and g.evaluate('document.body.dataset.page')=='pozitii')
    mo(); g.touchscreen.tap(187,60); g.wait_for_timeout(300); t('sheet: tap outside closes',opn()==0)
    mo(); g.tap('.more a[href="#jurnal"]'); g.wait_for_timeout(400); t('sheet: link opens the page',opn()==0 and g.evaluate('document.body.dataset.page')=='jurnal' and g.get_attribute('[data-more]','aria-current')=='true')
    go(g,'noaptea'); t('phone: simulated data is labelled','date simulate' in g.inner_text('.head')); h=g.locator('#view [data-l] .hit').bounding_box(); sy=g.evaluate('scrollY'); drag(h['x']+40,h['y']+80,120,0,200,6,False); g.wait_for_timeout(200); t('touch: chart is read by sliding',g.evaluate("getComputedStyle(document.querySelector('.tip')).opacity")!='0' and 'SpO₂' in g.inner_text('.tip')); g.wait_for_timeout(150); g.screenshot(path=O/'p-scrub.png'); tch('touchEnd'); g.wait_for_timeout(250); t('touch: reading ends with the finger',g.evaluate("getComputedStyle(document.querySelector('.tip')).opacity")=='0')
    drag(h['x']+100,h['y']+150,0,-120,200,8); g.wait_for_timeout(300); t('touch: the page still scrolls over a chart',g.evaluate('scrollY')>sy+40,str(g.evaluate('scrollY')))
    # Fresh page: after a synthetic drag, headless Chrome drops later clicks even on a blank page.
    c.close(); c,g=ctx(375,812,has_touch=True,is_mobile=True,device_scale_factor=2); g.goto(U+'?demo#noaptea'); g.wait_for_timeout(1500)
    g.tap('[data-e] >> nth=0'); g.wait_for_timeout(500); t('phone: a drop opens in a sheet with its chart',opn()==1 and 'puncte' in g.inner_text('dialog[open]') and g.locator('dialog[open] svg .l1').count()==1); g.screenshot(path=O/'p-drop.png'); g.tap('dialog .cx'); g.wait_for_timeout(400)
    go(g,'asistent'); g.screenshot(path=O/'p-ai0.png'); bb=lambda q:g.locator(q).first.bounding_box(); d1=bb('.dock'); tb=bb('.tabs'); t('assistant: question box sits above the tabs',0<tb['y']-d1['y']-d1['height']<24,str((d1,tb)))
    for q in [0,1]: g.tap(f'.dock .chip >> nth={q}'); g.wait_for_timeout(900)
    m=g.locator('#view .me').last.bounding_box()['y']; t('assistant: newest answer is in view',-2<m<420,str(m)); g.screenshot(path=O/'p-ai.png'); g.focus('.ask input'); g.wait_for_timeout(100); t('assistant: tabs step aside while typing',not g.is_visible('.tabs')); g.evaluate('document.activeElement.blur()')
    go(g,'rapoarte'); g.screenshot(path=O/'p-rap.png'); t('phone: report is on the first screen',bb('#view .paper')['y']<320); g.tap('#view summary'); t('phone: report options unfold',g.is_visible('textarea'))
    for w in (320,375,430):
        g.set_viewport_size({'width':w,'height':800}); go(g,'azi'); g.wait_for_timeout(300)
        r=g.evaluate("""(()=>{const b=document.querySelector('.chatbox'),i=b.querySelector('input'),s=getComputedStyle(i),x=document.createElement('canvas').getContext('2d'),c=b.getBoundingClientRect(),n=b.querySelector('.src');x.font=s.font;
            return [x.measureText(i.placeholder).width<=i.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight),[...b.querySelectorAll('.chip')].filter(e=>{const r=e.getBoundingClientRect();return r.left>=c.left-1&&r.right<=c.right+1&&e.scrollWidth<=e.clientWidth}).length,n.offsetHeight<1.8*parseFloat(getComputedStyle(n).lineHeight)]})()""")
        t(f'phone {w}: ask card shows 3 questions, whole placeholder, one-line note',r==[True,3,True],str(r))
    g.set_viewport_size({'width':375,'height':780})
    small=[]; tiny=[]
    for k in ['#land']+PG:
        (g.evaluate("history.replaceState(null,'',location.pathname+location.search);route()"),g.wait_for_timeout(400)) if k=='#land' else go(g,k)
        small+=[k+': '+x for x in g.evaluate("""[...document.querySelectorAll('button,a,select,summary,input[type=range],.chip,.sw,.seg label')].filter(e=>e.offsetParent&&!e.closest('[inert],[aria-hidden=true],.demo')).map(e=>{const r=e.getBoundingClientRect(),a=getComputedStyle(e,'::after'),x=a.position==='absolute'&&a.content!=='none'?-2*parseFloat(a.top||0):0;return [e.textContent.trim().slice(0,24)||e.tagName,r.width,r.height+Math.max(0,x)]}).filter(v=>v[2]<43.5||v[1]<36).map(v=>v.join(' '))""")]
        tiny+=[k+': '+x for x in g.evaluate("[...document.querySelectorAll('input:not([type=checkbox],[type=radio],[type=range]),select,textarea')].filter(e=>parseFloat(getComputedStyle(e).fontSize)<16).map(e=>e.outerHTML.slice(0,60))")]
    t('phone: every target is at least 44 px high',not small,str(sorted(set(small))[:12])); t('phone: no field makes iOS zoom',not tiny,str(tiny[:4])); c.close()
    css=(R/'src/v6/style.css').read_text(encoding='utf8')+(R/'src/v6/sum.css').read_text(encoding='utf8')+''.join(x.read_text(encoding='utf8') for x in sorted((R/'src/v6').glob('land*.css'))); import re
    t('css: no transition on everything, no ease-in, no zoom lock',not re.search(r'transition:all|ease-in[^-]|maximum-scale|user-scalable',css+(R/FILE).read_text(encoding='utf8')[:400]))
    hv=[l for l in css.splitlines() if re.search(r':hover(?!\))',l) and not l.startswith('@media(hover:hover) and (pointer:fine)')]; t('css: hover only for a mouse',not hv,str(hv)[:200])
    if N=='6':
        for w,h,tc in ((1440,900,False),(375,812,True)):
            c,g=ctx(w,h,has_touch=tc,is_mobile=tc); g.goto(U+'?demo'); g.wait_for_timeout(1500); tx=lambda: g.evaluate("document.querySelector('#land [data-story]').textContent")
            go2=lambda k:(g.evaluate("k=>{const r=document.querySelectorAll('#land .beat')[k].getBoundingClientRect(),s=innerWidth<900?document.querySelector('.stage').offsetHeight+60:0;scrollBy({top:r.top+r.height/2-s-(innerHeight-s)*.45,behavior:'instant'})}",k),g.wait_for_timeout(900))
            go2(0); a=tx(); f0=g.evaluate('Scene.frame'); go2(1); m=tx(); go2(2); z=tx(); f2=g.evaluate('Scene.frame'); go2(0); back=g.evaluate('Scene.frame')
            t(f'story {w}px: average, position, answer',('observat' in a) and ('67%' not in a) and ('67%' in m and '17%' in m and '11,4' not in m) and '11,4' in z,str((a,m,z)) if '11,4' not in z else ''); t(f'story {w}px: scroll moves it both ways',0<f0<200<580<f2<600 and back==f0,str((f0,f2,back)))
            g.mouse.move(5,5); g.evaluate("window.__f=[];(function w(){__f.push(Scene.frame);__n=requestAnimationFrame(w)})()")
            for i in range(30): g.evaluate('scrollBy(0,120)'); g.wait_for_timeout(16)
            g.wait_for_timeout(600); q=g.evaluate('__f'); t(f'story {w}px: frames stay in range',min(q)>=0 and max(q)<600,str((min(q),max(q)))); c.close()
        c,g=ctx(reduced_motion='reduce'); g.goto(U+'?demo'); g.wait_for_timeout(1200); fs=set()
        for k in range(40): g.evaluate('scrollBy(0,90)'); g.wait_for_timeout(20); fs.add(g.evaluate('Scene.frame'))
        t('story: reduced motion shows finished pictures only',fs<={0,190,390,599},str(fs)); c.close()
    c,g=ctx(); g.goto(U+'?demo#azi'); g.wait_for_timeout(1200)
    tp=lambda q:g.evaluate(f"document.querySelector('#view {q}').getBoundingClientRect().top"); bt=lambda q:g.evaluate(f"document.querySelector('#view {q}').getBoundingClientRect().bottom")
    t('azi: graph first, result below it',tp('.night')<160 and tp('.fnd')>bt('.night') and bt('.fnd')<900 and g.locator('#view .glass, #view .sky').count()==0,str([tp('.night'),bt('.fnd')])); t('azi: 36 drops named','36 de scăderi' in g.inner_text('.night'))
    for q in ('[data-low]','[data-deep]'): g.locator('#view '+q).first.click(); g.wait_for_timeout(600); t(f'azi: {q} opens the deepest drop',g.evaluate('document.body.dataset.page')=='noaptea' and g.is_visible('text=Toată noaptea')); go(g,'azi'); g.wait_for_timeout(300)
    g.select_option('#view [data-n]','demo-6'); g.wait_for_timeout(300); t('azi: weak night says why','prea slab' in g.inner_text('#view .fnd')); g.select_option('#view [data-n]','demo-0'); g.wait_for_timeout(300); t('azi: first night is the reference','reperul' in g.inner_text('#view .fnd') and g.locator('.night svg').count()>0); g.select_option('#view [data-n]','demo-13'); g.wait_for_timeout(400)
    for w2,h2 in ((375,812),(320,640)):
        c2,g2=ctx(w2,h2,has_touch=True,is_mobile=True); g2.goto(U+'?demo#azi'); g2.wait_for_timeout(900); t(f'azi {w2}: says the data is simulated','date simulate' in g2.inner_text('#view .head')); z=g2.evaluate("['.night','.fnd'].flatMap(q=>{const r=document.querySelector('#view '+q).getBoundingClientRect();return [r.top,r.bottom]}).concat(document.querySelector('.tabs').getBoundingClientRect().top)"); t(f'azi {w2}: graph starts high, no overflow',z[0]<190 and over(g2)<=0,str(z))
        if w2==375: t('azi 375: graph and result fit above the tabs',z[3]<=z[4],str(z))
        c2.close()
    for q,txt in (('.ridge','SpO₂'),('[data-t]','La aceeași poziție')):
        x=g.locator('#view '+q).first; x.scroll_into_view_if_needed(); bo=x.bounding_box(); g.mouse.move(bo['x']+bo['width']*.22,bo['y']+bo['height']*.5); g.mouse.move(bo['x']+bo['width']*.24,bo['y']+bo['height']*.5); g.wait_for_timeout(150); t(f'mouse reads {q}',txt in g.inner_text('.tip') and g.evaluate("getComputedStyle(document.querySelector('.tip')).opacity")!='0',g.inner_text('.tip'))
    t('ridge: deepest drop and hours are written','86% la 01:33' in g.inner_html('#view .ridge') and '03:00' in g.inner_html('#view .ridge')); t('ridge: scale and position strip',all(x in g.inner_text('#view .ridge') for x in ('96%','90%','88%','pe spate','pe o parte'))); t('ridge: the line reaches the deepest value',g.evaluate("(()=>{const n=S.cur,c=document.querySelector('#view .ridge sl-chart').props;return Math.abs(Math.min(...c.v.filter(x=>x!=null))-Math.min(...[...n.spo2].filter(x=>x===x)))<.01&&Math.round(c.deep.v)===86})()")); go(g,'pozitii'); g.click('[data-two] summary'); g.wait_for_timeout(400)
    r0=g.evaluate("(()=>{const r=document.querySelector('#view .res sl-chart');window.__r=r;const i=document.querySelector('#view input[type=range]');const a=performance.now();for(let v=0;v<=100;v+=2){i.value=v;i.dispatchEvent(new Event('input'))}return [(performance.now()-a)/51,r===document.querySelector('#view .res sl-chart')]})()"); t('slider: redraws within a frame',r0[0]<16 and r0[1],str(r0)); c.close()
    c,g=ctx(); g.goto(U+'?demo'); g.wait_for_timeout(1200); g.click('.hero [data-open]'); g.wait_for_timeout(1200); t('no duplicate ids after landing and app both drew',g.evaluate("(()=>{const i=[...document.querySelectorAll('[id]')].map(e=>e.id);return i.length===new Set(i).size})()")); g.screenshot(path=O/'azi.png'); g.evaluate('history.back()'); g.wait_for_timeout(600); t('back returns to the landing page',g.is_visible('#land h1')); g.screenshot(path=O/'hero.png'); g.evaluate("document.querySelector('#cum').scrollIntoView({behavior:'instant'});scrollBy(0,620)"); g.wait_for_timeout(700); g.screenshot(path=O/'story.png'); LAY=='6c' or g.click('.pick [data-n=b]'); g.wait_for_timeout(600); g.screenshot(path=O/'pick.png'); c.close()
    # the 3D person asleep: anatomy, the landing hero, Sumar
    rd=lambda g:g.wait_for_selector('body[data-ready]',state='attached')
    c,g=ctx(); g.goto(U+'?demo#sumar'); rd(g)
    ok=g.evaluate("""(()=>{const J=p=>Sleep3D.joints(Sleep3D.POSE[p]),l=J('stânga').J,r=J('dreapta').J,s=J('spate'),f=J('față'),u=J('ridicat').J;return {left:l[5][1]<l[9][1]-.15,right:r[9][1]<r[5][1]-.15,back:s.front[1]>.9&&s.face[1]>.8,front:f.front[1]<-.9,up:u[4][1]>u[0][1]+.5,bones:Object.keys(Sleep3D.POSE).every(p=>J(p).J.flat().every(Number.isFinite))}})()"""); t('body: each position lies on the right side of the body',all(ok.values()),str(ok))
    seg=[]; n=g.locator('.ptl [data-seek]').count()
    for k in range(n): seg.append(g.evaluate('Pose3D.api.state.name')); k<n-1 and g.click('[data-step="1"]')
    t('Sumar: the body follows the night',seg==g.evaluate('S.cur.pos.map(p=>p.p)') and g.locator('[data-3d] canvas').count()==1,str(seg)); g.evaluate('window.__a=Pose3D.api'); go(g,'azi'); t('Sumar: leaving the page frees the graphics',g.evaluate('__a.state.dead')); c.close()
    if N=='6':
        c,g=ctx(); g.goto(U+'?demo'); rd(g); g.wait_for_timeout(1500); a=g.evaluate('Hero.state.now'); g.wait_for_function('n=>Hero.state.now>n',arg=a,timeout=30000); d=g.evaluate('Hero.state.now'); g.click('.ctl button'); e=g.evaluate('Hero.state.now'); g.wait_for_timeout(800); t('hero: the night plays and can be stopped',a<d and g.evaluate('Hero.state.now')==e and g.get_attribute('.ctl button','aria-label')=='Pornește animația',str((a,d,e)))
        t('hero: the body matches the JSON at any moment',g.evaluate("(()=>{const n=S.demo.filter(n=>n.source==='demo').at(-1);for(let s=0;s<n.n;s+=300){Hero.seek(s);if(Hero.state.name!==Core.posAt(n,s))return s}return true})()")is True)
        g.evaluate("document.querySelector('.slp3 canvas').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()"); g.wait_for_timeout(600); t('hero: lost graphics leave the plain landscape',not g.is_visible('.slp3') and g.is_visible('#land h1')); c.close()
        c,g=ctx(); g.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl/.test(k)?null:o.call(this,k,...a)}"); g.goto(U+'?demo'); rd(g); t('hero: without WebGL the box goes away',not g.is_visible('.slp3')); go(g,'sumar'); t('Sumar: without WebGL it says so','nu pornește' in g.inner_text('[data-3d]')); c.close()
        c,g=ctx(375,812,has_touch=True,is_mobile=True,reduced_motion='reduce'); g.goto(U+'?demo'); rd(g); g.wait_for_timeout(1500); t('hero: reduced motion shows one still pose on the back',g.evaluate("!Hero.state.run&&Hero.state.name==='spate'&&Hero.state.k===1") and not g.is_visible('.ctl button')); c.close()
    # full rehearsal by keyboard
    c,g=ctx(); g.goto(U+'?demo'); g.wait_for_timeout(1500); want=['','','','azi','noaptea','pozitii','tendinte','inregistrare','asistent','rapoarte']; seen=['']
    for i in range(9): g.keyboard.press('PageDown'); g.wait_for_timeout(2300 if i<3 else 1200 if i!=6 else 9000); seen.append(g.evaluate('document.body.dataset.page')); i==6 and g.screenshot(path=O/'live.png')
    t('rehearsal: ten steps',seen==want,str(seen)); back=[]
    for i in range(9): g.keyboard.press('PageUp'); g.wait_for_timeout(700); back.append(g.evaluate('document.body.dataset.page'))
    t('rehearsal: backwards',back==want[:-1][::-1],str(back)); g.keyboard.press('r'); g.wait_for_timeout(1500); t('rehearsal: reset',g.evaluate('document.body.dataset.page')=='' and g.evaluate('S.demo.length')==14); c.close(); b.close()
t('no page errors',not errs,str(errs[:4])); print('failed:',bad); sys.exit(bad>0)
