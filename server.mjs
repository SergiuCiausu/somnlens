// SomnLens local server: serves the page on this computer and keeps the model credentials out of it.
//   npm install, then: npm start   ->  http://localhost:4173
import http from 'node:http'; import fs from 'node:fs/promises'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), Tools = createRequire(import.meta.url)('./src/v6/tools.js');
const PORT = +(process.env.PORT || 4173), MODEL = 'claude-opus-5-5', LIMIT = 8000;

const SYSTEM = `You explain sleep-screening results inside SomnLens, a prototype that counts oxygen drops during sleep. The person is not a clinician.

Answer in Romanian, in at most three short sentences, plain text, no lists, no headings, no emoji. Address the person with "tu".

Every number you write must be copied from a tool result, as digits, with a decimal comma. Never calculate, round differently or estimate. If no tool gives the number, say it is not available. Call the tools you need in one step; the app shows their results as cards, so do not repeat tables.

The average per hour depends on body position, so answer "better or worse" questions with compareNights, between the reference night and the latest night unless the person names others. Mention confidenceFromTwoNights when it is "scăzută", and use getTrend to say whether the direction holds over more nights.

This is screening. Do not say whether the person has or does not have apnea, do not suggest or change treatment, and do not reassure them that they can skip a doctor. Journal notes can coincide with a night, not explain it. addJournalEntry and createDoctorReport only show a card that the person approves, so say that it is waiting for approval.`;

const num = v => typeof v === 'number' && Number.isFinite(v) ? v : null, str = (v, re) => typeof v === 'string' && re.test(v) ? v : null;
// Keep only the fields the tools read, so nothing else from the page can reach the model.
function clean(ctx) {
  const p2 = o => ({ spate: num(o?.spate), lateral: num(o?.lateral) }), ev = L => (Array.isArray(L) ? L : []).slice(0, 5).map(e => ({ time: str(e.time, /^\d\d:\d\d$/), position: str(e.position, /^\p{L}{3,12}$/u), min: num(e.min), seconds: num(e.seconds) }));
  const nights = (Array.isArray(ctx?.nights) ? ctx.nights : []).slice(-30).map(n => ({ id: str(n.id, /^[\w-]{1,40}$/), key: str(n.key, /^\d{4}-\d\d-\d\d$/), date: str(n.date, /^\d{1,2} \p{L}{3,12}$/u), start: num(n.start), scored: n.scored === true, usable: num(n.usable), H: num(n.H), odi: num(n.odi), rate: p2(n.rate), hours: p2(n.hours), cnt: p2(n.cnt), share: num(n.share), low: num(n.low), min: num(n.min), hrAvg: num(n.hrAvg), drops: num(n.drops), top: ev(n.top), topBack: ev(n.topBack), topSide: ev(n.topSide) })).filter(n => n.key && n.date && n.start != null && n.usable != null);
  const risk = Array.isArray(ctx?.risk) && ctx.risk.length === 8 ? ctx.risk.map(x => x ? 1 : 0) : null;
  return { nights, risk, cur: str(ctx?.cur, /^\d{4}-\d\d-\d\d$/), ref: str(ctx?.ref, /^\d{4}-\d\d-\d\d$/) };
}

// One question, up to three model calls, one shared time limit. Any doubt ends in { reason }, and the page shows its prepared answer.
export async function ask(client, body, limit = LIMIT) {
  const q = typeof body?.q === 'string' ? body.q.trim().slice(0, 400) : '', ctx = clean(body?.ctx); if (!q || !ctx.nights.length) return { reason: 'offline' };
  const fixed = Tools.guard(q); if (fixed) return { text: fixed, cards: [] };
  const signal = AbortSignal.timeout(limit), sources = [], cards = [];
  const messages = [{ role: 'user', content: `Nights with data: ${ctx.nights.map(n => n.key + (n.scored ? '' : ' (not scored)')).join(', ')}. Latest: ${ctx.cur}. Reference: ${ctx.ref || 'none'}.\n\nQuestion: ${q}` }];
  try {
    for (let turn = 0; turn < 3; turn++) {
      const r = await client.beta.messages.create({ model: MODEL, max_tokens: 4000, system: SYSTEM, tools: Tools.DEFS, messages, output_config: { effort: 'low' }, cache_control: { type: 'ephemeral' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, { signal, maxRetries: 0 });
      if (r.stop_reason === 'refusal') return { reason: 'refused' };
      if (r.stop_reason === 'tool_use') {
        const results = r.content.filter(b => b.type === 'tool_use').map(b => {
          try { const o = Tools.run(b.name, b.input, ctx); sources.push(o.result); if (o.card && !cards.some(c => JSON.stringify(c) === JSON.stringify(o.card))) cards.push(o.card); return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(o.result) }; }
          catch (e) { return { type: 'tool_result', tool_use_id: b.id, content: e.message, is_error: true }; }
        });
        messages.push({ role: 'assistant', content: r.content }, { role: 'user', content: results }); continue;
      }
      if (r.stop_reason !== 'end_turn') return { reason: 'offline' };
      const text = r.content.filter(b => b.type === 'text').map(b => b.text).join('').trim(); if (!text) return { reason: 'offline' };
      if (Tools.verdict(text)) return { reason: 'refused' };
      const n = Tools.numbersOk(text, sources, q); if (!n.ok) { console.warn('Stopped an answer with unsourced numbers:', n.bad.join(', ')); return { reason: 'numbers' }; }
      return { text, cards: cards.slice(0, 2) };
    }
    return { reason: 'offline' };
  } catch (e) { console.warn('Model call failed:', e?.status || '', e?.name || 'error'); return { reason: 'offline' }; }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png' };
export function serve(getClient, port = PORT) {
  const s = http.createServer(async (req, res) => {
    const send = (c, b, t = 'application/json') => { res.writeHead(c, { 'content-type': t, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); res.end(b); }, p = s.address().port, hosts = [`localhost:${p}`, `127.0.0.1:${p}`];
    if (!hosts.includes(req.headers.host)) return send(403, '{}');                                             // another site pointing its name at this computer
    const u = new URL(req.url, 'http://localhost').pathname;
    if (req.method === 'GET' && u === '/api/health') return send(200, JSON.stringify({ ai: !!getClient() }));
    if (req.method === 'POST' && u === '/api/ask') {
      if (!hosts.map(h => 'http://' + h).includes(req.headers.origin) || !/^application\/json/.test(req.headers['content-type'] || '')) return send(403, '{}');
      if (!getClient()) return send(503, '{"reason":"offline"}');
      let b = ''; for await (const c of req) { b += c; if (b.length > 2e5) return send(413, '{}'); }
      try { b = JSON.parse(b); } catch { return send(400, '{}'); } return send(200, JSON.stringify(await ask(getClient(), b)));
    }
    const file = u === '/' ? '6-somnlens.html' : /^\/assets\/[\w-]+\.png$/.test(u) ? u.slice(1) : null;         // nothing else on disk is served
    if (req.method !== 'GET' || !file) return send(404, '{}');
    try { send(200, await fs.readFile(path.join(here, file)), TYPES[path.extname(file)]); } catch { send(404, '{}'); }
  });
  return new Promise((ok, no) => s.once('error', no).listen(port, '127.0.0.1', () => ok(s)));
}

// npm run phone: the page alone, for devices on the same Wi-Fi. No model, no other file.
export function servePhone(port) {
  const s = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost').pathname, file = u === '/' ? '6-somnlens.html' : /^\/assets\/[\w-]+\.png$/.test(u) ? u.slice(1) : null;
    try { if (req.method !== 'GET' || !file) throw 0; const b = await fs.readFile(path.join(here, file)); res.writeHead(200, { 'content-type': TYPES[path.extname(file)], 'cache-control': 'no-store' }); res.end(b); } catch { res.writeHead(404); res.end(); }
  });
  return new Promise((ok, no) => s.once('error', no).listen(port, '0.0.0.0', () => ok(s)));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv.includes('--phone')) {
    await servePhone(PORT + 1); console.log('Open one of these on a phone on the same Wi-Fi. Stop with Ctrl+C.');
    for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`  http://${a.address}:${PORT + 1}/?demo`);
  } else await main();
}
async function main() {
  let client = null; await serve(() => client); console.log(`SomnLens: http://localhost:${PORT}\nPresentation: http://localhost:${PORT}/?demo`);
  try { const { default: Anthropic } = await import('@anthropic-ai/sdk'), c = new Anthropic(); await c.models.retrieve(MODEL); client = c; console.log('AI model connected.'); }
  catch (e) { console.log('AI model not connected, prepared answers are used.', e.code === 'ERR_MODULE_NOT_FOUND' ? 'Run npm install first.' : `Reason: ${e.status || ''} ${e.name}`); }
}
