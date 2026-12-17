/* The JSON files of data/. build.py packs them into the page, because a double-clicked file can't read its neighbours.
   In Node (tests) the same files are read from disk. */
const Data = (() => {
  // Long number lists travel as steps from one value to the next: { d: scale, v: [...] }.
  const open = o => { if (Array.isArray(o)) return o.map(open); if (!o || typeof o !== 'object') return o; if (o.d && o.v) { let p = 0; return o.v.map(x => x === null ? null : (p += x) / o.d); } return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, open(v)])); };
  const D = { index: null, nights: [], waves: [], journal: {}, async load() {
    if (D.index) return; const t = document.getElementById('somn-data').textContent, b = Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0));
    Object.assign(D, open(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json()));
  } };
  if (typeof module !== 'undefined') { const fs = require('fs'), dir = __dirname + '/../../data/', get = f => JSON.parse(fs.readFileSync(dir + f, 'utf8')); D.index = get('index.json'); D.nights = D.index.nights.map(k => get(`nights/${k}.json`)); D.waves = D.index.waves.map(k => get(`waves/${k}.json`)); D.journal = get('journal.json').entries; }
  return D;
})();
if (typeof module !== 'undefined') module.exports = Data;
