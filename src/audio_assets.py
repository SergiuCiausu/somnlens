"""Use the verified, offline resources embedded in 6-somnlens.html for both builds."""
import base64, gzip, hashlib, io, json, re, sys, zipfile
from pathlib import Path

DIGESTS = {
    'runtime': '4a0ee6fec235696192cef2e855a57bf56314b2ebcb14ab7932d2acf3fd1688b8',
    'loader': 'b9cd5366d4b460d58f151b02ce0ec5784e13130ffb67396cbb532a52ad14c966',
    'wasm': 'cdd5c603a5225d85dbb30944fa1e66c46a76790ec246682c4f3d88c571b5a3a6',
    'model': '4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf'
}
TAG = '<script id="audio-assets" type="application/json">'
PATTERN = TAG + r'(.*?)</script>'

def resources(page):
    match = re.search(PATTERN, page)
    if match:
        data = json.loads(match[1])
        files = {k: gzip.decompress(base64.b64decode(data[k])) for k in DIGESTS}
    else:
        root = Path(__file__).resolve().parents[1] / '.local'
        mp = root / 'node_modules/@mediapipe/tasks-audio'
        files = dict(runtime=(mp/'audio_bundle.cjs').read_bytes(),
                     loader=(mp/'wasm/audio_wasm_nosimd_internal.js').read_bytes(),
                     wasm=(mp/'wasm/audio_wasm_nosimd_internal.wasm').read_bytes(),
                     model=(root/'yamnet.tflite').read_bytes())
        data = {k: base64.b64encode(gzip.compress(v, mtime=0)).decode() for k,v in files.items()}
    for key, digest in DIGESTS.items():
        if hashlib.sha256(files[key]).hexdigest() != digest:
            raise ValueError(f'Unexpected SHA-256 for {key}')
    labels = zipfile.ZipFile(io.BytesIO(files['model'])).read('yamnet_label_list.txt').decode().splitlines()
    if len(labels) != 521 or [labels[i] for i in (0,38,42)] != ['Speech','Snoring','Cough']:
        raise ValueError('Unexpected YAMNet class map')
    return TAG + json.dumps(data, separators=(',', ':')) + '</script>', files['model']

if __name__ == '__main__':
    page = Path(sys.argv[1]).read_text(encoding='utf8')
    dest = Path(sys.argv[2])
    dest.mkdir(parents=True, exist_ok=True)
    # The APK runs TFLite natively, so omit the web-only WASM and duplicate model.
    (dest/'yamnet.tflite').write_bytes(resources(page)[1])
    (dest/'index.html').write_text(re.sub(PATTERN, '', page), encoding='utf8')
