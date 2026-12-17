"""App screens for landing 6d, taken from the built 6-somnlens.html at phone size.  python src/shots6.py, then build again."""
import io,pathlib
from PIL import Image
from playwright.sync_api import sync_playwright
R=pathlib.Path(__file__).parent.parent; O=R/'src/v6/screens'; O.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); g=b.new_page(viewport={'width':375,'height':780},device_scale_factor=2,reduced_motion='reduce',has_touch=True,is_mobile=True)
    g.goto((R/'6-somnlens.html').as_uri()+'?demo#jurnal'); g.wait_for_timeout(2500)
    for k,page in [('azi','jurnal'),('noaptea','noaptea'),('pozitii','pozitii'),('tendinte','statistici')]:   # file names kept from the older pages
        g.evaluate(f"nav('{page}',true)"); g.wait_for_timeout(900); f=O/(k+'.webp'); Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(f,quality=84,method=6); print(f.name,f.stat().st_size//1024,'KB')
