/* Runs the 14 demo nights through the web app's engine and saves what the watch shows.
   Every number and rounding comes from src/v6/core.js. The Kotlin app only displays these strings.
     node wear/tools/export-demo.cjs          write the file
     node wear/tools/export-demo.cjs --check  fail if the file no longer matches the engine */
const fs = require('fs'), path = require('path');
const V6 = path.join(__dirname, '../../src/v6'), OUT = path.join(__dirname, '../app/src/main/assets/nights.json');
const Core = require(path.join(V6, 'core.js')), { f } = require(path.join(V6, 'data.js'));

// The comparison wording is taken from base.js itself, so the watch cannot drift from the Poziții page.
const base = fs.readFileSync(path.join(V6, 'base.js'), 'utf8');
const line = name => { const m = base.match(new RegExp(`^const ${name} = (.+);\\r?$`, 'm')); if (!m) throw Error(`src/v6/base.js no longer has ${name}`); return new Function(`return (${m[1]})`)(); };
const verdict = line('verdict'), sureT = line('sureT');
const plain = s => s.replace(/<[^>]+>/g, '');
const p0 = x => Math.round(x * 100), num = x => x == null ? '–' : f(x);

const nights = Core.demo().map(Core.analyse);

// Same reference night as S.pick() in base.js: the first earlier night that can be compared.
function comparison(n) {
  const ref = nights.find(r => r.start < n.start && !Core.why(r));
  if (!ref) return null;
  const c = Core.compare(ref, n);
  if (!c.ok) return null;
  const t = Core.trend(nights.filter(x => x.start >= ref.start && x.start <= n.start), ref.share);
  const more = c.sure === 'scăzută' && t.clear && t.dir === c.dir ? ` Dar aceeași direcție apare în ${t.used} nopți.` : '';
  return { against: ref.date, text: plain(verdict(c, n)), sure: sureT(c) + more };
}
function backVsSide(n) {
  const why = Core.why(n); if (why) return why;
  const b = num(n.rate.spate), s = num(n.rate.lateral);
  return b === s ? 'Oxigenul scade la fel de des pe spate și pe o parte.' : n.rate.spate > n.rate.lateral ? 'Pe spate, oxigenul scade mai des.' : 'Pe o parte, oxigenul scade mai des.';
}

const out = nights.map(n => ({
  id: n.id, date: n.date, span: `${Core.clock(n, 0)}–${Core.clock(n, n.n)}`, simulated: n.source === 'demo',
  scored: n.scored, usable: f(n.usable), minUsable: String(Core.RULE.minUsable),
  // ODI: oxygen drops per hour of good signal, averaged over the night. Nights without a score get none, as in the web app.
  odi: n.scored ? f(n.odi) : '–', lowest: n.min == null ? '–' : `${Math.round(n.min)}%`,
  backShare: n.share == null ? '–' : `${p0(n.share)}%`, backHours: f(n.hours.spate),
  rateBack: num(n.rate.spate), rateSide: num(n.rate.lateral),
  // Bar lengths only, relative to the larger of the two rates.
  barBack: +((n.rate.spate || 0) / Math.max(n.rate.spate || 0, n.rate.lateral || 0, 1)).toFixed(3),
  barSide: +((n.rate.lateral || 0) / Math.max(n.rate.spate || 0, n.rate.lateral || 0, 1)).toFixed(3),
  verdict: backVsSide(n), comparison: comparison(n)
}));
const text = JSON.stringify(out, null, 1) + '\n';

if (process.argv.includes('--check')) {
  const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') === text;
  console.log(same ? `PASS ${out.length} nights match core.js` : 'FAIL nights.json is out of date: run node wear/tools/export-demo.cjs');
  process.exitCode = same ? 0 : 1;
} else { fs.writeFileSync(OUT, text); console.log(`${out.length} nights written`); }
