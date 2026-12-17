import sys,asyncio,pathlib
from playwright.sync_api import sync_playwright
# usage: shot.py out.png url w h [full] [js]
out,url,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); full='full' in sys.argv[5:6]; js=sys.argv[6] if len(sys.argv)>6 else None
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':w,'height':h})
    pg.on('console',lambda m:print(m.type,m.text[:600]) if 'ERR_FILE_NOT_FOUND' not in m.text and 'GPU stall' not in m.text else None); pg.on('pageerror',lambda e:print('PAGEERR',e))
    pg.goto(url); pg.wait_for_timeout(1500)
    if js: print('js:',pg.evaluate(js)); pg.wait_for_timeout(900)
    print('overflow-x:',pg.evaluate('document.documentElement.scrollWidth-innerWidth'))
    pg.screenshot(path=out,full_page=full); b.close()
