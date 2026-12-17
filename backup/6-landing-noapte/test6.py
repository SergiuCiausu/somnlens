"""Browser checks for version 6, with the network off.  python src/test6.py"""
import json,pathlib,subprocess,sys
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).parent.parent; U=(R/'6-somnlens.html').as_uri(); O=R/'.shots'; O.mkdir(exist_ok=True); bad=0; errs=[]
def t(n,ok,x=''):
    global bad; bad+=not ok; print('PASS' if ok else 'FAIL',n,x)
PG=['azi','noaptea','nopti','pozitii','tendinte','asistent','rapoarte','jurnal','risc','dispozitiv','inregistrare','start']
TXT="document.querySelector('#app').innerText"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def ctx(w=1440,h=900,**k):
        c=b.new_context(viewport={'width':w,'height':h},offline=True,accept_downloads=True,**k); g=c.new_page(); g.set_default_timeout(15000)
        g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_FILE_NOT_FOUND' not in m.text else None); return c,g
    go=lambda g,k:(g.evaluate(f"nav('{k}',true)"),g.wait_for_timeout(250))
    over=lambda g:g.evaluate('document.documentElement.scrollWidth-innerWidth')
    # first run, stored nights, reload
    c,g=ctx(); g.goto(U); g.wait_for_timeout(1800); t('opens on the landing page',g.is_visible('#land h1'))
    g.click('.pick [data-n=b]'); g.wait_for_timeout(700); t('guess is answered','mai des' in g.inner_text('.say') and g.is_visible('.rev .card'))
    g.click('.hero [data-open]'); g.wait_for_timeout(500); t('transition plays',g.locator('.dawn').count()==1); g.screenshot(path=O/'dawn.png'); g.wait_for_timeout(1600); t('transition ends, first run opens',g.locator('.dawn').count()==0 and 'Ce face' in g.inner_text('#view h1'))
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
    go(g,'azi'); g.screenshot(path=O/'one.png'); t('1 night: no claim of change','reperul' in g.inner_text('#view h1'))
    t('import: same night refused','interval' in (imp('a2.csv',A),g.inner_text('dialog'))[1]); g.click('dialog .pri')
    for n,x in [('empty.csv',''),('words.csv','salut\nce\nfaci\nbine'),('wrong.csv','a,b\n1,2\n3,4')]: s=imp(n,x,False); t('import: '+n+' explained','nu a putut' in s,s.split('\n')[2][:70])
    imp('b.csv',B); go(g,'azi'); h=g.inner_text('#view h1'); t('2 nights: cautious headline','prea devreme' in h,h); t('2 nights: right numbers','11,4' in g.inner_text('.glass') and '27%' in g.inner_text('.glass'))
    s=imp('g.csv',G); t('import: gappy file has no score','fără scor' in s); t('import: gap is drawn','contact slab' in g.inner_html('#view [data-l]')); g.screenshot(path=O/'gap.png')
    raw=js("const o=[];for(const l of C.board(N[13],0,1500))o.push(l);process.stdout.write(o.join('\\n'))"); s=imp('raw.csv',raw); t('import: raw board lines','semnal brut' in s,s.split('\n')[3] if len(s.split('\n'))>3 else '')
    go(g,'pozitii'); g.wait_for_timeout(200); t('positions: refuses thin data with a reason','nu se pot compara' in g.inner_text('#view [data-p]'),g.inner_text('#view [data-p] p'))
    go(g,'nopti'); g.click('.mn summary >> nth=0'); g.wait_for_timeout(150); g.screenshot(path=O/'nopti.png'); g.click('[data-ren] >> nth=0'); g.fill('dialog input','<b>Test</b>'); g.click('dialog .pri'); g.wait_for_timeout(300); t('rename, shown as plain text','<b>Test</b>' in g.inner_text('.nl'))
    with g.expect_download() as d: g.click('.mn summary >> nth=0'); g.click('[data-csv] >> nth=0')
    t('export one night',d.value.suggested_filename.endswith('.csv'))
    g.click('.mn summary >> nth=0') if not g.evaluate("document.querySelector('.mn').open") else None; g.click('[data-del] >> nth=0'); g.click('dialog .btn:not(.pri)'); g.wait_for_timeout(200); t('delete can be cancelled',g.evaluate('S.mine.length')==4)
    g.click('.mn summary >> nth=0') if not g.evaluate("document.querySelector('.mn').open") else None; g.click('[data-del] >> nth=0'); g.click('dialog .pri'); g.wait_for_timeout(400); t('delete asks, then deletes',g.evaluate('S.mine.length')==3)
    go(g,'jurnal'); g.click('.chip >> nth=0'); g.click('form .pri'); g.wait_for_timeout(300); g.reload(); g.wait_for_timeout(1500); t('nights and journal survive a reload',g.evaluate('S.mine.length')==3 and g.evaluate('Object.keys(S.jr).length')==1)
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
    # demo set on every page, three widths, reduced motion
    for w,h in [(1440,900),(820,1100),(375,812)]:
        c,g=ctx(w,h,reduced_motion='reduce'); g.goto(U+'?demo'); g.wait_for_timeout(1500); ov=[over(g)]; g.screenshot(path=O/f'land-{w}.png',full_page=True)
        for k in PG:
            go(g,k); g.wait_for_timeout(350); x=g.evaluate(TXT); ov.append(over(g)); g.screenshot(path=O/f'{k}-{w}.png',full_page=True)
            if 'undefined' in x or 'NaN' in x: t(f'{w} {k} text',False)
        t(f'{w}px: no sideways scroll',max(ov)<=0,str(ov)); c.close()
    c,g=ctx(reduced_motion='reduce'); g.goto(U+'?demo'); g.wait_for_timeout(1200); g.click('.hero [data-open]'); g.wait_for_timeout(150); t('reduced motion: plain cut',g.locator('.dawn').count()==0 and g.evaluate('location.hash')=='#azi'); t('14 nights: headline','nu mai bine' in g.inner_text('#view h1'))
    go(g,'noaptea'); g.click('[data-e] >> nth=0'); t('drop explained','puncte' in g.inner_text('[data-x]'))
    go(g,'pozitii'); bad0=[]
    for v in range(0,101,10): g.evaluate(f"(()=>{{const r=document.querySelector('#view [data-p] input');r.value={v};r.oninput()}})()"); 'mai multe' in g.inner_text('#view .verdict') or bad0.append(v)
    t('positions: second night worse at every mix',not bad0,str(bad0))
    go(g,'asistent')
    for q,w in [('Am apnee?','medicul'),('M-am trezit sufocându-mă','112'),('Chiar dorm mai bine?','11,4'),('Cât face 2+2?','Nu am un răspuns'),('<img src=x onerror=alert(1)>','Nu am')]: g.fill('.ask input',q); g.press('.ask input','Enter'); g.wait_for_timeout(300); a=g.inner_text('.ai >> nth=-1'); t('assistant: '+q,w in a,a[:80].replace('\n',' '))
    g.fill('.ask input','Pregătește raportul'); g.press('.ask input','Enter'); g.wait_for_timeout(300); g.click('.ai >> nth=-1 >> [data-ok]'); g.wait_for_timeout(900); t('assistant: report opens after approval',g.evaluate('location.hash')=='#rapoarte' and 'simulate' in g.inner_text('.paper')); g.fill('textarea','<i>Sforăit</i>'); t('report: note is plain text','<i>Sforăit</i>' in g.inner_text('.paper')); g.pdf(path=O/'raport.pdf',format='A4',print_background=True); c.close()
    # full rehearsal by keyboard
    c,g=ctx(); g.goto(U+'?demo'); g.wait_for_timeout(1500); want=['','','','azi','noaptea','pozitii','tendinte','inregistrare','asistent','rapoarte']; seen=['']
    for i in range(9): g.keyboard.press('PageDown'); g.wait_for_timeout(2300 if i<3 else 1200 if i!=6 else 9000); seen.append(g.evaluate('document.body.dataset.page')); i==6 and g.screenshot(path=O/'live.png')
    t('rehearsal: ten steps',seen==want,str(seen)); back=[]
    for i in range(9): g.keyboard.press('PageUp'); g.wait_for_timeout(700); back.append(g.evaluate('document.body.dataset.page'))
    t('rehearsal: backwards',back==want[:-1][::-1],str(back)); g.keyboard.press('r'); g.wait_for_timeout(1500); t('rehearsal: reset',g.evaluate('document.body.dataset.page')=='' and g.evaluate('S.demo.length')==14); c.close(); b.close()
t('no page errors',not errs,str(errs[:4])); print('failed:',bad); sys.exit(bad>0)
