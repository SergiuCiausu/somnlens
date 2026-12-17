"""Builds the five self-contained pages. Fonts are subset and embedded, so they work offline.
   python src/build.py"""
import base64,io,pathlib,re,sys
from audio_assets import resources
S=pathlib.Path(__file__).parent; O=S.parent; C=S/'.fontcache'; C.mkdir(exist_ok=True)
G=pathlib.Path.home()/'.claude/skills/font-advisor/.cache/google-fonts/ofl'
F={'Google Sans':'googlesans/GoogleSans[GRAD,opsz,wght].ttf','Geologica':'geologica/Geologica[CRSV,SHRP,slnt,wght].ttf','Zalando Sans':'zalandosans/ZalandoSans[wdth,wght].ttf','Zalando Sans Expanded':'zalandosansexpanded/ZalandoSansExpanded[wght].ttf'}
def font(n):
    c=C/(n.replace(' ','')+'.b64')
    if not c.exists():
        original = O/'backup/6-inainte-de-remotion/src/.fontcache'/c.name
        if original.exists(): c.write_bytes(original.read_bytes())
    if not c.exists():
        from fontTools.ttLib import TTFont
        from fontTools import subset
        from fontTools.varLib import instancer
        t=TTFont(G/F[n]); o=subset.Options(); o.layout_features=['kern','liga','calt',*([] if 'Zalando' in n else ['tnum']),'mark','mkmk','ccmp','locl']; s=subset.Subsetter(o); s.populate(unicodes=[*range(32,127),*range(160,256),*map(ord,'ăĂâÂîÎșȘțȚ–—„”“’…₂≥≤−·→×')]); s.subset(t)
        lim={a.axisTag:None for a in t['fvar'].axes if a.axisTag!='wght'}; lim['wght']=(300,700); t=instancer.instantiateVariableFont(t,lim)
        t.flavor='woff'; b=io.BytesIO(); t.save(b); c.write_text(base64.b64encode(b.getvalue()).decode())
    return f'@font-face{{font-family:"{n}";font-weight:300 700;font-display:block;src:url(data:font/woff;base64,{c.read_text()})}}'
r=lambda n:(S/n).read_text(encoding='utf8')
def page(out,title,fonts,css,js,body='',desc=''):
    if '--audio' in sys.argv and out != '6-somnlens.html': return
    h=f'<!DOCTYPE html>\n<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><meta name="description" content="{desc}"><style>{"".join(map(font,fonts))}\n{"".join(map(r,css))}</style></head><body>{r(body) if body else ""}<script>\n{chr(10).join(map(r,js))}\n</script></body></html>'
    (O/out).write_text(h,encoding='utf8'); print(out,len(h)//1024,'KB')
Z=['Zalando Sans','Zalando Sans Expanded']; D='Screening nocturn pentru semne de apnee în somn. Prototip cu date simulate.'
page('1-dashboard-relief.html','SomnLens',['Google Sans'],['base.css','relief.css'],['data.js','art.js','ui.js','relief.js'],desc=D)
page('2-dashboard-nocturn.html','SomnLens',['Geologica'],['base.css','nocturn.css'],['data.js','art.js','ui.js','nocturn.js'],desc=D)
page('3-dashboard-pod.html','SomnLens',Z,['base.css','pod.css'],['data.js','art.js','ui.js','pod.js'],desc=D)
if (S/'zi.html').exists(): page('4-landing-zi.html','SomnLens: vezi ce ascunde media',['Google Sans'],['base.css','zi.css'],['data.js','art.js','ui.js','zi.js'],'zi.html',D)
if (S/'noapte.html').exists(): page('5-landing-noapte.html','SomnLens: ce se schimbă când dormi',Z,['base.css','noapte.css'],['data.js','art.js','ui.js','noapte.js'],'noapte.html',D)

def v6(out='6-somnlens.html',land='land.html',extra=()):
    """Version 6 has its own phone-first stylesheet, so it no longer reads the files of versions 1 to 5 (except the shared art.js).
    6b, 6c and 6d are the same app with another landing page: land-b/c/d.html, plus a small stylesheet on top of land.css."""
    body=re.sub(r'\{\{(\w+)\}\}',lambda m:'data:image/webp;base64,'+base64.b64encode((S/'v6/screens'/(m[1]+'.webp')).read_bytes()).decode(),r('v6/'+land))
    css='\n'.join([''.join(map(font,Z)),r('v6/style.css'),r('v6/land.css'),*[r('v6/'+x) for x in extra]])
    js='\n'.join(r(x) for x in ['v6/ui.js','v6/data.js','art.js','v6/kit.js','v6/core.js','v6/tools.js','v6/base.js','v6/device.js','v6/assistant.js','v6/pages-nights.js','v6/pages-you.js','v6/app.js'])
    if out == '6-somnlens.html':
        path = O/out
        assets = resources(path.read_text(encoding='utf8') if path.exists() else '')[0]
        body += assets
        css += '\n' + r('v6/audio.css')
        audio = '\n'.join(r('v6/'+x+'.js') for x in ['audio-core','audio-import','audio-track','audio-browser','audio-ui'])
        js = js.replace(r('v6/app.js'), audio + '\n' + r('v6/app.js'))
    assert '</script' not in js
    if '--audio' in sys.argv and out != '6-somnlens.html': return
    h=f'<!DOCTYPE html>\n<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="theme-color" content="#c3e1fb"><meta name="format-detection" content="telephone=no"><title>SomnLens</title><meta name="description" content="{D}"><style>{css}</style></head><body><a class="skip" href="#view" onclick="event.preventDefault();(document.getElementById(\'app\').hidden?document.getElementById(\'sus\'):document.getElementById(\'view\')).focus()">Sari la conținut</a>{body}<script>\n{js}\n</script></body></html>'
    (O/out).write_text(h,encoding='utf8'); print(out,len(h)//1024,'KB')
v6(land='land-6.html',extra=['land-c.css','land-6.css'])   # version 6 uses the story layout
v6('6a-noapti.html')                         # the landing page version 6 had before
v6('6b-test.html','land-b.html',['land-b.css']); v6('6c-poveste.html','land-c.html',['land-c.css'])
if (S/'v6/screens/azi.webp').exists(): v6('6d-aplicatia.html','land-d.html',['land-d.css'])   # screens come from src/shots6.py
