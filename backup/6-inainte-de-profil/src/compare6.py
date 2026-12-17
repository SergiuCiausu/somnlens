"""Builds 6-compara.html: the four landing layouts side by side, with a live preview.  python src/compare6.py (after build.py)"""
import base64,io,pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).parent.parent
L=[('6-somnlens.html','6 · Original','Text left, sphere right. Two-night test, steps that follow the scroll, feature cards.','The balanced page you already had.'),
('6b-test.html','6b · The test first','The two nights are the hero. You pick one, then the page shows why it misleads.','People understand it by guessing wrong. Recommended for the jury.'),
('6c-poveste.html','6c · The story','Sphere behind the mountains, then three chapters with very large numbers.','A story you can tell while scrolling.'),
('6d-aplicatia.html','6d · The app','A phone with the real app in the hero, then its four screens in tabs.','Showing that the product exists.')]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); T=[]
    for f,*_ in L:
        g=b.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce'); g.goto((R/f).as_uri()); g.wait_for_timeout(1500); o=io.BytesIO(); Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((720,450)).save(o,'webp',quality=82); T.append(base64.b64encode(o.getvalue()).decode()); g.close()
cards=''.join(f'<button type="button" data-f="{f}" aria-pressed="{str(i==1).lower()}"><img src="data:image/webp;base64,{T[i]}" width="720" height="450" alt=""><b>{n}</b><span>{d}</span><em>Bets on: {w}</em></button>' for i,(f,n,d,w) in enumerate(L))
(R/'6-compara.html').write_text('''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SomnLens landing layouts</title><style>
*{box-sizing:border-box}body{margin:0;padding:28px clamp(16px,3vw,44px) 44px;font:15px/1.5 system-ui,sans-serif;color:#1d2150;background:#ecebfa}h1{font-size:24px;margin:0 0 18px}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}.g button{display:grid;gap:5px;align-content:start;text-align:left;font:inherit;color:inherit;padding:10px 10px 14px;border:2px solid transparent;border-radius:18px;background:#fff;cursor:pointer}.g button[aria-pressed=true]{border-color:#4a63d9}.g img{width:100%;height:auto;border-radius:10px;margin-bottom:5px}.g span,.g em{font-style:normal;color:#4a5084;font-size:14px}:focus-visible{outline:3px solid #d9406f;outline-offset:2px}
.b{display:flex;gap:10px;align-items:center;margin:24px 0 12px;flex-wrap:wrap}.b button,.b a{font:inherit;color:inherit;min-height:42px;padding:8px 16px;border-radius:99px;border:1px solid #b9bde0;background:#fff;text-decoration:none;cursor:pointer}.b [aria-pressed=true]{background:#1d2150;color:#fff}.b a{margin-left:auto}
#s{position:relative;overflow:hidden;border-radius:18px;background:#cfd2ee;margin:auto;box-shadow:0 14px 40px rgba(50,40,130,.18)}iframe{border:0;display:block;transform-origin:0 0}</style></head><body>
<h1>SomnLens: four layouts, one design</h1><div class="g">'''+cards+'''</div>
<div class="b"><button type="button" data-w="1440" aria-pressed="true">Laptop</button><button type="button" data-w="375" aria-pressed="false">Phone</button><a target="_blank">Open full page</a></div><div id="s"><iframe title="Live preview"></iframe></div>
<script>const $=s=>document.querySelector(s),A=s=>[...document.querySelectorAll(s)],i=$('iframe'),s=$('#s');let w=1440;
function fit(){const W=document.body.clientWidth-parseFloat(getComputedStyle(document.body).paddingLeft)*2,h=w===375?812:900,k=Math.min(1,W/w);i.style.width=w+'px';i.style.height=h+'px';i.style.transform='scale('+k+')';s.style.width=w*k+'px';s.style.height=h*k+'px'}
function go(b){A('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));i.src=$('.b a').href=b.dataset.f}
A('[data-f]').forEach(b=>b.onclick=()=>go(b));A('[data-w]').forEach(b=>b.onclick=()=>{w=+b.dataset.w;A('[data-w]').forEach(x=>x.setAttribute('aria-pressed',x===b));fit()});addEventListener('resize',fit);fit();go(A('[data-f]')[1])</script></body></html>''',encoding='utf8'); print('6-compara.html',(R/'6-compara.html').stat().st_size//1024,'KB')
