/* Assistant: fixed safety answers first, then the model through the local server if switched on, else prepared answers */
const AI = { server: null, async check() { if (this.server != null) return this.server; let ok = false; if (/^https?:$/.test(location.protocol)) try { const r = await fetch('api/health', { signal: AbortSignal.timeout(1500) }); ok = r.ok && !!(await r.json()).ai; } catch { } return this.server = ok; } };
const aiCtx = () => ({ nights: S.nights.slice(-30).map(Tools.pack), cur: S.cur?.key, ref: S.ref?.key, risk: S.risk });
const tool = (n, a) => Tools.run(n, a, aiCtx());
const ANS = [
  { k: /^(?!.*(pozi|spate|lateral|parte|stanga|dreapta)).*(mai bine|mai rau|compar|schimbat)/, q: 'Chiar dorm mai bine?', r: () => {
    const c = cmp(); if (!c.ok) return { t: c.reason };
    const T = tnd(30), same = T.clear && T.dir === c.dir, o = tool('compareNights', { dateA: S.ref.key, dateB: S.cur.key, backPercent: null });
    return { t: c.dir === 0 ? `Diferența e mică. La aceeași poziție, rata este ${f(c.a)} pe oră pe ${S.ref.date} și ${f(c.b)} pe ${S.cur.date}.` : `${c.dir > 0 ? 'Nu pare' : 'Pare că da'}. Media a trecut de la ${f(S.ref.odi)} la ${f(S.cur.odi)} pe oră, dar la aceeași împărțire a pozițiilor rata trece de la ${f(c.a)} la ${f(c.b)}. ${same ? `Aceeași direcție apare în ${T.used} nopți.` : sureT(c)}${c.dir > 0 && same ? ' Merită discutat cu un medic.' : ''}`, c: o.card };
  } },
  { k: /pozi|spate|lateral|parte|stanga|dreapta/, q: 'În ce poziție scade mai des?', r: () => { const p = C1.positions(S.nights), o = tool('getPositions', {}); return { t: !p.ready ? `Încă nu știm. Este nevoie de cel puțin ${C1.RULE.minPosition} ore cu semnal bun pe spate și pe o parte. Ai ${f(p.back.h)} și ${f(p.side.h)}.` : `${!p.dir ? 'Nu este o diferență clară.' : `${p.dir > 0 ? 'Pe spate' : 'Pe o parte'}${p.ratio ? `, de ${ratio(p.ratio)} ori mai des` : ''}.`} Pe spate sunt ${f(p.back.rate)} scăderi pe oră, pe o parte ${f(p.side.rate)}, din ${p.used.length} nopți cu semnal bun.`, c: o.card }; } },
  { k: /tend|sapt|nopti|evolu|directi/, q: 'Cum au evoluat nopțile mele?', r: () => {
    const T = tnd(14), o = tool('getTrend', { nights: 14 }), x = o.result;
    return { t: !x.enough ? `Nopți care se pot compara: ${T.used}. Pentru o direcție este nevoie de cel puțin 5.` : `Rata ajustată la poziție ${T.dir > 0 ? 'crește' : T.dir < 0 ? 'scade' : 'nu arată o direcție clară'}: de la ${f(x.firstAdjusted)} la ${f(x.lastAdjusted)} pe oră. Media observată trece de la ${f(x.firstObserved)} la ${f(x.lastObserved)}.`, c: o.card };
  } },
  { k: /adanc|episo|eveni|scader|minim|cand/, q: 'Când au fost cele mai adânci scăderi?', r: () => { const o = tool('listEvents', { date: S.cur.key, position: 'any' }); return { t: o.card ? `Iată cele mai adânci momente din noaptea de ${S.cur.date}. Le poți deschide pe pagina Noaptea, cu pulsul alături.` : 'Algoritmul nu a găsit scăderi în această noapte.', c: o.card }; } },
  { k: /semnal|senzor|incred|calit/, q: 'Pot avea încredere în noaptea asta?', r: () => { const o = tool('getSignalQuality', { date: S.cur.key }); return { t: `${S.cur.scored ? 'Da, pentru o comparație cu nopțile tale.' : 'Nu pentru un scor, are prea puțin semnal bun.'} Senzorul nu este calibrat clinic, deci scăderile relative sunt mai sigure decât valoarea absolută a oxigenului.`, c: o.card }; } },
  { k: /raport|medic|doctor|pdf/, q: 'Pregătește raportul pentru medic', r: () => ({ t: 'Îl vezi înainte să îl tipărești. Nu se trimite nicăieri.', c: tool('createDoctorReport', { from: S.nights[Math.max(0, S.nights.length - 14)].key, to: S.nights[S.nights.length - 1].key }).card }) },
  { k: /risc|stop|chestionar/, q: 'Ce scor de risc am?', r: () => { const o = tool('getRiskProfile', {}); return { t: o.card ? 'Acesta este scorul din chestionarul completat de tine.' : 'Nu ai completat încă profilul de risc.', c: o.card }; } },
  { k: /rezum|noapte|azi|dormit/, q: 'Rezumă ultima noapte', r: () => { const n = S.cur, o = tool('getNightSummary', { date: n.key }); return { t: `În noaptea de ${n.date} au fost ${n.events.length} scăderi ale oxigenului în ${f(n.usable)} ore cu semnal bun.${n.scored ? '' : ' Sunt prea puține ore pentru un scor.'}${n.rate.spate && n.rate.lateral && n.scored ? ` Pe spate: ${f(n.rate.spate)} pe oră, pe o parte: ${f(n.rate.lateral)}.` : ''}`, c: o.card }; } }
];
function prepared(q) {
  if (!S.cur) return { t: 'Nu ai încă nopți înregistrate. Înregistrează una sau deschide nopțile demo.' };
  const s = Tools.plain(q), a = ANS.find(x => x.q === q) || ANS.find(x => x.k.test(s));
  return a ? a.r() : { t: 'Nu am un răspuns pregătit pentru asta. Încearcă una dintre întrebările de mai jos.' };
}
const WHY = { offline: 'Modelul nu a răspuns la timp. Răspuns pregătit.', numbers: 'Răspunsul modelului avea o cifră fără sursă și a fost oprit. Răspuns pregătit.', refused: 'Modelul nu a răspuns la această întrebare. Răspuns pregătit.' };
async function askModel(q) {
  try {
    const r = await fetch('api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ q, ctx: aiCtx() }), signal: AbortSignal.timeout(9000) }), j = await r.json();
    if (!r.ok || !j.text) return { fail: j.reason in WHY ? j.reason : 'offline' };
    return { t: j.text, cards: j.cards };
  } catch { return { fail: 'offline' }; }
}
function assistant(el, o = {}) {
  el.innerHTML = `<div class="log" aria-live="polite"></div><div class="dock"><div class="chips">${ANS.slice(0, o.chips || 7).map((a, i) => `<button type="button" class="chip" data-i="${i}">${a.q}</button>`).join('')}</div><form class="ask"><input aria-label="Întreabă asistentul" placeholder="Întreabă despre nopțile tale…" autocomplete="off" enterkeyhint="send" maxlength="400"><button class="btn pri ic" aria-label="Trimite">${I('send')}</button></form><p class="fine src"></p></div>`;
  const log = $('.log', el), src = () => { $('.src', el).textContent = (S.ai && AI.server ? 'Model AI activ. Primește doar rezultate calculate.' : 'Răspunsuri pregătite, calculate din nopțile tale, fără model AI.') + ' Nu înlocuiesc medicul.'; };
  AI.check().then(src); src(); let busy = false;
  const say = async (q, first) => {
    if (busy) return; busy = true;
    const me = document.createElement('div'); me.className = 'me'; me.textContent = q; log.append(me); const d = document.createElement('div'); d.className = 'ai'; log.append(d);
    const show = (t, cards, note) => { d.innerHTML = esc(t).split(/\n+/).map(x => `<p>${x}</p>`).join(''); (cards || []).forEach(c => c && renderCard(c, d)); if (note) d.insertAdjacentHTML('beforeend', `<p class="fine">${note}</p>`); };
    const local = note => { const p = prepared(q); show(p.t, [p.c], note); };
    try {
      const g = Tools.guard(q);
      if (g) show(g);
      else if (S.ai && S.cur && await AI.check()) { d.innerHTML = '<p class="sm wait">Verific nopțile tale</p>'; const m = await askModel(q); m.fail ? local(WHY[m.fail]) : show(m.t, m.cards); }
      else local();
    } finally { busy = false; }
    if (log.children.length > 2 || !first) me.scrollIntoView({ block: o.scroll ? 'start' : 'nearest', behavior: Art.still ? 'auto' : 'smooth' });
  };
  el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) say(ANS[b.dataset.i].q); };
  $('form', el).onsubmit = e => { e.preventDefault(); const i = $('input', el), q = i.value.trim(); if (q && !busy) { say(q); i.value = ''; } };
  if (o.first != null && S.cur) say(ANS[o.first].q, true);
  return { say, refresh: src };
}
