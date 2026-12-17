"""Builds prezentare.html and ecrane.html (laptop, phone, watch). Both work offline.   python src/prezentare/build.py"""
import base64,json,pathlib,re,subprocess
H=pathlib.Path(__file__).parent; S=H.parent; O=S.parent; r=lambda p:p.read_text(encoding='utf8')
js="const fs=require('fs'),C=require('./src/v6/core.js');const N=C.demo().map(C.analyse).filter(n=>n.source==='demo'),P=C.positions(N),b=N[N.length-1],lie=b.pos.filter(p=>p.p!=='ridicat').reduce((a,p)=>a+p.to-p.from,0)/60;const e=eval(fs.readFileSync('src/v6/pages-pos.js','utf8').match(/const every = ([^\\n]+?);?\\r?\\n/)[1]);console.log(JSON.stringify({back:e(P.back.rate),side:e(P.side.rate),ratio:P.ratio,n:P.used.length,lie,drops:b.events.length}))"
P=json.loads(subprocess.run(['node','-e',js],cwd=O,capture_output=True,text=True,encoding='utf8',check=True).stdout); print(P)
assert f"{P['ratio']:.1f}"=='3.5' and P['n']==13,'The demo nights changed: update the notes, the drops in deck.js and the source line'
font=lambda n:f'@font-face{{font-family:"{n}";font-weight:300 700;font-display:block;src:url(data:font/woff;base64,{r(S/".fontcache"/(n.replace(" ","")+".b64"))})}}'
logo=re.search(r'const LOGO = `(.+?)`',r(S/'v6/kit.js'))[1]
def page(out,title,body,css,js,**v):
    v={'logo':logo,**v}; html=re.sub(r'\{\{(\w+)\}\}',lambda m:str(v[m[1]]),r(H/body)); code='\n'.join(map(r,js)); assert '</script' not in code
    cls=' class="day"' if body=='ecrane.html' else ''
    h=f'<!DOCTYPE html>\n<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><style>{font("Zalando Sans")}{font("Zalando Sans Expanded")}\n{"".join(r(H/c) for c in css)}</style></head><body{cls}>{html}<script>\n{code}\n</script></body></html>'
    (O/out).write_text(h,encoding='utf8'); print(out,len(h)//1024,'KB')
page('prezentare.html','SomnLens: prezentare','slides.html',['deck.css'],[S/'art.js',S/'v6/sleep3d.js',H/'deck.js'],back=P['back'],side=P['side'])
img=lambda n:'data:image/webp;base64,'+base64.b64encode((H/'screens'/(n+'.webp')).read_bytes()).decode(); m=round(P['lie'])
page('ecrane.html','SomnLens pe laptop, telefon și ceas','ecrane.html',['deck.css','ecrane.css'],[S/'art.js',H/'ecrane.js'],laptop=img('laptop'),telefon=img('telefon'),pct=round(min(100,m/4.8)),hours=f'{m//60} h'+(f' {m%60}' if m%60 else ''),drops=P['drops'])
