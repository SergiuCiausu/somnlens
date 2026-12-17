/* Draws the web app's mountains (src/art.js) with a night palette and saves them for the watch.
     node wear/tools/mountains.cjs */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '../app/src/main/res/drawable-nodpi/mountains.png');
const src = fs.readFileSync(path.join(__dirname, '../../src/art.js'), 'utf8');
const Art = new Function('matchMedia', 'location', `${src}\nreturn Art;`)(() => ({ matches: true }), { search: '' });

let img; const W = 640, H = 400;
const cv = { getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: i => { img = i.data; } }) };
Art.mountains(cv, { w: W, h: H, hor: .5, scale: 54, cam: 17, seed: 7, pal: { lit: [240, 104, 156], mid: [91, 84, 190], dark: [16, 17, 46], fog: [52, 48, 112] } });

const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
const raw = Buffer.alloc(H * (W * 4 + 1)); for (let y = 0; y < H; y++) Buffer.from(img.buffer, y * W * 4, W * 4).copy(raw, y * (W * 4 + 1) + 1);
fs.writeFileSync(OUT, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
console.log('mountains.png', fs.statSync(OUT).size >> 10, 'KB');
