"""Offline audio checks. Input is a public test WAV, never the system microphone."""
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = (root/'6-somnlens.html').as_uri()
fixture = Path(sys.argv[1]).resolve(strict=True)
assert fixture.suffix == '.wav'

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=[
        '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
        '--use-file-for-fake-audio-capture='+str(fixture)])
    ctx = browser.new_context(viewport={'width':390,'height':844},offline=True)
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(12000)
    p.goto(url)
    p.click('.hero a[href="#sunete"]')
    p.wait_for_selector('[data-try]')
    assert not p.is_checked('[data-save]')
    for width in (320,375,430,820,1440):
        p.set_viewport_size({'width':width,'height':844})
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    p.set_viewport_size({'width':390,'height':844})
    p.click('[data-try]')
    p.click('[data-event=e2]')
    assert 'spate' in p.inner_text('[data-signals]')
    assert p.locator('.sensor-lanes polyline').count()==2
    assert p.is_visible('[data-cursor]')
    assert p.evaluate('''() => [...document.querySelectorAll('.signal-line svg')].every(svg =>
      svg.getBoundingClientRect().bottom <= svg.parentElement.getBoundingClientRect().bottom+1)''')
    assert p.locator('[data-mark].picked').get_attribute('data-mark') == 'e2'
    p.click('[data-filter=cough]')
    assert p.locator('[data-event]').count()==1
    with p.expect_download() as downloaded:
        p.click('[data-json]')
    assert json.loads(downloaded.value.path().read_text()) == json.loads((root/'docs/audio-session.v1.example.json').read_text())
    p.click('[data-back]')
    assert p.evaluate('AudioStore.all()')==[]
    print('PASS demo, filters, layout, export')
    p.click('[data-test]')
    p.wait_for_selector('[data-note]:visible')
    assert p.evaluate('AudioStore.all()')==[]
    p.click('[data-save]')
    p.click('[data-begin]')
    p.wait_for_selector('[data-end]:enabled')
    p.wait_for_timeout(5700)
    p.click('[data-end]')
    p.wait_for_selector('[data-json]')
    first = p.evaluate('AudioStore.all()')[0]
    assert not first['fallback'] and first['validAudioMs'] > 4500
    assert any(e['label']=='cough' for e in first['events']), first
    with p.expect_download() as export:
        p.click('[data-json]')
    text = export.value.path().read_text()
    assert p.evaluate('json=>readAudio(json).source',text)=='phone_mic'
    assert 'clip' not in text and 'file:' not in text and 'bytes' not in text
    p.reload()
    p.click('.history-row')
    p.click('[data-event=e1]')
    p.wait_for_function('document.querySelector("audio")?.currentTime>0')
    print('PASS playback after reload, duration',p.evaluate('document.querySelector("audio").duration'))
    p.check('[data-detail] input')
    p.select_option('[data-detail] select','speech')
    p.click('[data-edit]')
    p.wait_for_selector('[data-event=e1]:has-text("Nu sunt eu")')
    ev = p.evaluate('AudioStore.all()')[0]['events'][0]
    assert ev['label']==first['events'][0]['label'] and ev['correction']=='speech'
    p.click('[data-event=e1]')
    p.click('[data-delete]')
    p.click('dialog[open] .pri')
    p.wait_for_function('!document.querySelector("audio")')
    assert not p.evaluate('AudioStore.all()')[0]['events'][0].get('clip')
    p.click('[data-erase]')
    p.click('dialog[open] .pri')
    p.wait_for_selector('[data-begin]')
    count = """()=>new Promise(ok=>{
      const r=indexedDB.open('somnlens-audio');
      r.onsuccess=()=>{ const q=r.result.transaction('clips').objectStore('clips').count(); q.onsuccess=()=>ok(q.result); };
    })"""
    assert p.evaluate('AudioStore.all()')==[] and p.evaluate(count)==0
    p.click('[data-begin]')
    p.wait_for_selector('[data-end]:enabled')
    p.wait_for_timeout(5300)
    p.click('[data-end]')
    p.wait_for_selector('[data-json]')
    assert p.evaluate(count)==0 and p.evaluate('AudioStore.all()')[0]['events']
    print('PASS correction, deletion, metadata-only')
    p.goto(url+'?demo#noaptea')
    with p.expect_file_chooser() as picker:
        p.get_by_text('Adaugă pista audio · JSON').click()
    picker.value.set_files(root/'docs/audio-session.v1.example.json')
    p.fill('dialog input[name=offset]','2000')
    p.click('dialog .pri')
    p.wait_for_selector('p[role=status]:has-text("Secunda 14")')
    print('PASS dashboard, +2000 ms')
    p.goto(url+'#sunete')
    p.evaluate("()=>{ navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')} }")
    p.click('[data-begin]')
    p.wait_for_selector('[data-note]:visible')
    assert 'blocat' in p.inner_text('[data-note]')
    p.click('[data-try]')
    p.wait_for_selector('.demo-label')
    assert not errors, errors
    print('PASS permission denied and demo')
    browser.close()
