/* The JSON files of data/. build.py packs them into the page, because a double-clicked file can't read its neighbours.
   In Node (tests) the same files are read from disk. */
// build.py stores the large parts of the page gzipped, in script elements the browser doesn't run.
const unpack = id => new Response(new Blob([Uint8Array.from(atob(document.getElementById(id).textContent.trim()), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')));
// The charts (ui.js) are one of them. Once added as a script, UI and the app's own names see each other as if it had always been there.
async function loadUI() { const s = document.createElement('script'); s.textContent = await unpack('somn-ui').text(); document.head.append(s); if (typeof UI === 'undefined') throw Error('ui.js did not start'); }
const Data = (() => {
  // Long number lists travel as steps from one value to the next: { d: scale, v: [...] }.
  const open = o => { if (Array.isArray(o)) return o.map(open); if (!o || typeof o !== 'object') return o; if (o.d && o.v) { let p = 0; return o.v.map(x => x === null ? null : (p += x) / o.d); } return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, open(v)])); };
  const D = { index: null, nights: [], waves: [], journal: {}, forum: [], async load() {
    if (D.index) return; Object.assign(D, open(await unpack('somn-data').json()));
  } };
  if (typeof module !== 'undefined') { const fs = require('fs'), dir = __dirname + '/../../data/', get = f => JSON.parse(fs.readFileSync(dir + f, 'utf8')); D.index = get('index.json'); D.nights = D.index.nights.map(k => get(`nights/${k}.json`)); D.waves = D.index.waves.map(k => get(`waves/${k}.json`)); D.journal = get('journal.json').entries; D.forum = get('forum.json').posts; }
  return D;
})();
if (typeof module !== 'undefined') module.exports = Data;
