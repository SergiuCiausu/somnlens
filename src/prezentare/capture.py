"""Takes the two app screens for ecrane.html from the built 6-somnlens.html.   python src/prezentare/capture.py, then build.py"""
import io,pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
H=pathlib.Path(__file__).parent; R=H.parents[1]; O=H/'screens'; O.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='chromium',args=['--use-angle=d3d11','--ignore-gpu-blocklist'])
    for name,page,w,h,phone in [('laptop','jurnal',1440,900,False),('telefon','pozitii',390,844,True)]:
        g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if phone else 1.5,reduced_motion='reduce',has_touch=phone,is_mobile=phone,offline=True); g.goto((R/'6-somnlens.html').as_uri()+'?demo#'+page); g.wait_for_function("document.body.dataset.ready==='1'",timeout=60000); g.wait_for_timeout(4000)
        Image.open(io.BytesIO(g.screenshot(timeout=120000))).convert('RGB').save(O/(name+'.webp'),quality=88,method=6); print(name,g.evaluate('location.hash')); g.close()
