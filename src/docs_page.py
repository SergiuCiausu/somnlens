"""Builds docs/somn-si-cancer.html from docs/somn-si-cancer.md and docs/surse.md, in the style of version 6.
   python src/docs_page.py"""
import html,math,pathlib,re
S=pathlib.Path(__file__).parent; D=S.parent/'docs'
r=lambda p:p.read_text(encoding='utf8')
MD,SRC=r(D/'somn-si-cancer.md'),r(D/'surse.md')

# ---------- a small markdown reader: only what the two files use ----------
def inline(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'\[([^\]]+)\]\((https?://(?:[^()\s]|\([^()]*\))+)\)',r'<a href="\2">\1</a>',t)
    t=re.sub(r'\[[^\]]+\]\(surse\.md\)','<a href="#sources">the sources</a>',t)
    t=re.sub(r'\[(\d+(?:, \d+)*)\]',lambda m:'<span class="ref">'+' '.join(f'<a href="#s{n}" aria-label="Source {n}">{n}</a>' for n in m[1].split(', '))+'</span>',t)
    t=re.sub(r'\s+(<span class="ref">)','\u00a0\\1',t)
    return re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
def blocks(t):
    out=[]
    for b in re.split(r'\n\s*\n',t.strip()):
        if b.startswith('- '): out.append(('ul','<ul>'+''.join(f'<li>{inline(x)}</li>' for x in re.split(r'\n?^- ',b,flags=re.M) if x.strip())+'</ul>'))
        elif b.startswith('> '): out.append(('quote',f'<blockquote lang="ro">{inline(b[2:])}</blockquote>'))
        elif b.startswith('|'): out.append(('table',''))   # the apnea table is drawn as a chart
        else: out.append(('p',f'<p>{inline(b)}</p>'))
    return out
part=re.split(r'^## (.+)\n',MD,flags=re.M); SEC={part[i]:blocks(part[i+1]) for i in range(1,len(part),2)}
def text(name,*kinds): return ''.join(h for k,h in SEC[name] if not kinds or k in kinds)

# ---------- interval charts. Every figure must also be in surse.md, or the build stops ----------
def chart(title,note,lo,hi,ticks,groups):
    x=lambda v:round(100*math.log(v/lo)/math.log(hi/lo),2); o=''
    for head,ref,rows in groups:
        o+=f'<div class="fg"><h4>{inline(f"{head} [{ref}]")}</h4><ul>'
        for label,v,a,b in rows:
            line=next(l for l in SRC.splitlines() if l.startswith(f'| {ref} |'))
            assert f'{v} ({a}–{b})' in line,(ref,label,v,a,b)
            f,l,h=map(float,(v,a,b)); assert lo<=l and h<=hi
            none=l<=1<=h; say='no significant link' if none else 'higher' if f>1 else 'lower'
            o+=f'<li class="ivr{" no" if none else ""}"><span class="fl">{label}</span><span class="fp" aria-hidden="true"><i class="one" style="left:{x(1)}%"></i><i class="ci" style="left:{x(l)}%;width:{round(x(h)-x(l),2)}%"></i><i class="dot" style="left:{x(f)}%"></i></span><span class="fv"><b>{v}</b> {a}–{b}<span class="vh">, {say}</span></span></li>'
        o+='</ul></div>'
    ax=''.join(f'<i style="left:{x(t)}%">{t}</i>' for t in ticks)
    return f'<figure class="card forest"><figcaption><h3>{title}</h3><p class="sm">{note}</p></figcaption>{o}<div class="ivr axis" aria-hidden="true"><span class="fl"></span><span class="fp">{ax}</span><span class="fv"></span></div><p class="key"><span><i class="k"></i>Significant</span><span><i class="k no"></i>Not significant, the line touches 1</span></p></figure>'
APNEA=chart('Three studies of apnea, three questions','Each dot is the risk compared with the group named. 1 means no difference. The line is the 95% confidence interval.',.35,18,[.5,1,2,4,8,16],[
 ('Cancer deaths, compared with no apnea',5,[('Mild','1.1','0.5','2.7'),('Moderate','2.0','0.7','5.5'),('Severe','4.8','1.7','13.2')]),
 ('New cancers, compared with no diagnosis',4,[('Apnea diagnosis','1.44','1.32','1.57')]),
 ('New cancers, compared with mild apnea',6,[('Moderate','0.72','0.40','1.29'),('Severe','0.87','0.52','1.45')])])
QUALITY=chart('Sleep quality and new cancers','Risk compared with good sleep or no diagnosis.',.85,2.3,[1,1.5,2],[
 ('English adults aged 50 and over',1,[('Poor sleep quality','1.586','1.149','2.189')]),
 ('US veterans',4,[('Any sleep disorder','1.45','1.37','1.54'),('Insomnia','1.39','1.27','1.52')]),
 ('Breast cancer, 34 studies',16,[('Poor sleep quality','1.09','1.05','1.13')]),
 ('UK Biobank, genetic analysis',13,[('Insomnia','1.02','0.98','1.07')])])
HOURS=chart('Short and long sleep, pooled studies','Risk of a new cancer compared with average sleep.',.7,1.55,[.75,1,1.25,1.5],[
 ('All cancers, 555,678 people',7,[('Short','1.05','0.90','1.24'),('Long','0.92','0.76','1.12')]),
 ('All cancers, 723,337 people',8,[('Short','1.06','0.92','1.23'),('Long','0.91','0.78','1.07')]),
 ('All cancers, 1,550,524 people',9,[('Short','1.01','0.97','1.05'),('Long','1.02','0.97','1.07'),('Long, colorectal only','1.21','1.08','1.34')]),
 ('Breast cancer, 65,410 cases',10,[('Short','0.99','0.98','1.01'),('Long','1.01','0.98','1.04')])])

# ---------- sources ----------
src=''; n=0
for head,body in re.findall(r'^## (.+?)\n(.*?)(?=^## |\Z)',SRC,flags=re.M|re.S):
    rows=re.findall(r'^\| (\d+) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \| (.+?) \|$',body,flags=re.M)
    if not rows: continue
    src+=f'<h3>{head}</h3><ol class="src">'
    for i,study,who,res,free,status in rows:
        n+=1; a,t=re.match(r'\*\*(.+?)\*\*(.*)',study).groups()
        free='Free to read: '+inline(free) if 'http' in free else 'Not in PubMed Central'
        src+=f'<li id="s{i}" tabindex="-1"><span class="n">{i}</span><div class="st"><p class="au">{html.escape((a+t.split("[")[0]).strip(" ."))}</p><p>{inline(t[t.index("["):])}</p></div><div class="sr"><p class="sm">{inline(who)}</p><p>{inline(res)}</p><p class="fine">{free}. Checked: {status}.</p></div></li>'
    src+='</ol>'
assert n==17,n
limits=blocks(SRC.split('## Limits of this list\n')[1])[0][1]
how=inline(re.search(r'^HR, RR.+$',SRC,flags=re.M)[0])

LOGO=re.search(r'LOGO = `(.+?)`',r(S/'v6/kit.js'))[1]
say=SEC['What SomnLens may say']; q=[h for k,h in say if k=='quote']; ps=[h for k,h in say if k=='p']; never=next(h for k,h in say if k=='ul')
assert len(q)==2 and len(ps)==4
def split(id,name,fig): return f'<section id="{id}"><div class="w two"><div class="prose"><h2>{name}</h2>{text(name)}</div>{fig}</div></section>'
intro=inline(part[0].split('\n',1)[1].strip()).replace('Numbers in brackets','Small numbers').replace('which has','which have'); short=SEC['Short answer']
body=f'''<a class="skip" href="#main">Skip to content</a><div id="land" class="doc">
<header class="top"><div class="w"><a class="logo" href="../6-somnlens.html">{LOGO}<span>SomnLens</span></a><a href="#apnea">Apnea</a><a href="#quality">Sleep quality</a><a href="#hours">Hours</a><a href="#say">What we may say</a><a class="btn" href="#sources">Sources</a></div></header>
<main id="main" tabindex="-1">
<section class="intro"><div class="w"><h1>{html.escape(re.match(r"# (.+)",MD)[1])}</h1><p class="lead">{intro}</p><div class="answers">{short[0][1]}</div><p class="after">{short[1][1][3:-4]}</p></div></section>
{split("apnea","Sleep apnea",APNEA)}
{split("quality","Sleep quality and insomnia",QUALITY)}
{split("hours","Hours of sleep",HOURS)}
<section id="clock"><div class="w two even"><div class="prose"><h2>Body clock</h2>{text("Body clock")}</div><div class="prose"><h2>After a breast cancer diagnosis</h2>{text("After a breast cancer diagnosis")}</div></div></section>
<section id="say"><div class="w"><h2>What SomnLens may say</h2><div class="two even"><div class="card">{ps[0]}{q[0]}{ps[1]}{q[1]}</div><div class="prose">{ps[2]}{never}{ps[3]}</div></div></div></section>
<section id="sources"><div class="w"><div class="prose"><h2>Sources</h2><p>{how}</p></div>{src}<div class="prose limits"><h3>Limits of this list</h3>{limits}</div></div></section>
</main><footer class="w"><span>SomnLens, prototype for HealthON 2026</span><span>Background reading. Not medical advice.</span></footer></div>'''
fonts=''.join(f'@font-face{{font-family:"{f}";font-weight:300 700;font-display:block;src:url(data:font/woff;base64,{r(S/".fontcache"/(f.replace(" ","")+".b64"))})}}' for f in ['Zalando Sans','Zalando Sans Expanded'])
css='\n'.join([fonts,r(S/'v6/style.css'),r(S/'v6/land.css'),r(S/'docs-page.css')])
js="const t=document.querySelector('.top'),f=()=>t.classList.toggle('on',scrollY>8);addEventListener('scroll',f,{passive:true});f()"
h=f'<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#c3e1fb"><title>Sleep and cancer | SomnLens</title><meta name="description" content="What 17 studies say about sleep and cancer, and what SomnLens may say about it."><style>{css}</style></head><body>{body}<script>{js}</script></body></html>'
(D/'somn-si-cancer.html').write_text(h,encoding='utf8'); print('docs/somn-si-cancer.html',len(h)//1024,'KB')
