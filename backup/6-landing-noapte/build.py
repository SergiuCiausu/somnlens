"""Builds the five self-contained pages. Fonts are subset and embedded, so they work offline.
   python src/build.py"""
import base64,io,pathlib,sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer
S=pathlib.Path(__file__).parent; O=S.parent; C=S/'.fontcache'; C.mkdir(exist_ok=True)
G=pathlib.Path.home()/'.claude/skills/font-advisor/.cache/google-fonts/ofl'
F={'Google Sans':'googlesans/GoogleSans[GRAD,opsz,wght].ttf','Geologica':'geologica/Geologica[CRSV,SHRP,slnt,wght].ttf','Zalando Sans':'zalandosans/ZalandoSans[wdth,wght].ttf','Zalando Sans Expanded':'zalandosansexpanded/ZalandoSansExpanded[wght].ttf'}
def font(n):
    c=C/(n.replace(' ','')+'.b64')
    if not c.exists():
        t=TTFont(G/F[n]); o=subset.Options(); o.layout_features=['kern','liga','calt',*([] if 'Zalando' in n else ['tnum']),'mark','mkmk','ccmp','locl']; s=subset.Subsetter(o); s.populate(unicodes=[*range(32,127),*range(160,256),*map(ord,'ăĂâÂîÎșȘțȚ–—„”“’…₂≥≤−·→×')]); s.subset(t)
        lim={a.axisTag:None for a in t['fvar'].axes if a.axisTag!='wght'}; lim['wght']=(300,700); t=instancer.instantiateVariableFont(t,lim)
        t.flavor='woff'; b=io.BytesIO(); t.save(b); c.write_text(base64.b64encode(b.getvalue()).decode())
    return f'@font-face{{font-family:"{n}";font-weight:300 700;font-display:block;src:url(data:font/woff;base64,{c.read_text()})}}'
r=lambda n:(S/n).read_text(encoding='utf8')
def page(out,title,fonts,css,js,body='',desc=''):
    h=f'<!DOCTYPE html>\n<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><meta name="description" content="{desc}"><style>{"".join(map(font,fonts))}\n{"".join(map(r,css))}</style></head><body>{r(body) if body else ""}<script>\n{chr(10).join(map(r,js))}\n</script></body></html>'
    (O/out).write_text(h,encoding='utf8'); print(out,len(h)//1024,'KB')
Z=['Zalando Sans','Zalando Sans Expanded']; D='Screening nocturn pentru semne de apnee în somn. Prototip cu date simulate.'
page('1-dashboard-relief.html','SomnLens',['Google Sans'],['base.css','relief.css'],['data.js','art.js','ui.js','relief.js'],desc=D)
page('2-dashboard-nocturn.html','SomnLens',['Geologica'],['base.css','nocturn.css'],['data.js','art.js','ui.js','nocturn.js'],desc=D)
page('3-dashboard-pod.html','SomnLens',Z,['base.css','pod.css'],['data.js','art.js','ui.js','pod.js'],desc=D)
if (S/'zi.html').exists(): page('4-landing-zi.html','SomnLens: vezi ce ascunde media',['Google Sans'],['base.css','zi.css'],['data.js','art.js','ui.js','zi.js'],'zi.html',D)
if (S/'noapte.html').exists(): page('5-landing-noapte.html','SomnLens: ce se schimbă când dormi',Z,['base.css','noapte.css'],['data.js','art.js','ui.js','noapte.js'],'noapte.html',D)

def v6():
    """Landing 5 and dashboard 1 in one file. The landing styles are nested under #land so they can't reach the app."""
    n=r('noapte.css').split('\n',1); night=n[0].replace(':root{','body.night{'); land=n[1]
    k='@keyframes fall{to{top:105%}}'; q='@keyframes rim{0%,100%{opacity:.35;scale:.5 1}50%{opacity:1;scale:1 1}}'
    for x in (k,q): assert x in land; land=land.replace(x,'')
    zi='\n'.join(l for l in r('zi.css').splitlines() if l.startswith(('.pick{','.rev{'))); assert zi.count('\n')==1
    day=r('relief.css').replace(':root{','body{',1).replace('--font:"Google Sans",system-ui,sans-serif;--display:"Google Sans",system-ui,sans-serif','--font:"Zalando Sans",system-ui,sans-serif;--display:"Zalando Sans Expanded","Zalando Sans",sans-serif')
    css='\n'.join([''.join(map(font,Z)),r('base.css'),day,night,k+q,'#land{'+land+zi+'}',r('v6/app.css')])
    js='\n'.join(r(x) for x in ['v6/data.js','art.js','v6/kit.js','v6/core.js','v6/tools.js','v6/base.js','v6/device.js','v6/assistant.js','v6/pages-nights.js','v6/pages-you.js','v6/app.js'])
    assert '</script' not in js
    h=f'<!DOCTYPE html>\n<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SomnLens</title><meta name="description" content="{D}"><style>{css}</style></head><body class="night"><a class="skip" href="#view" onclick="event.preventDefault();(document.getElementById(\'app\').hidden?document.getElementById(\'sus\'):document.getElementById(\'view\')).focus()">Sari la conținut</a>{r("v6/land.html")}<script>\n{js}\n</script></body></html>'
    (O/'6-somnlens.html').write_text(h,encoding='utf8'); print('6-somnlens.html',len(h)//1024,'KB')
v6()
