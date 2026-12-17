/* Assistant rules shared by the page and the local server: tools, fixed safety answers, number check. */
const Tools = (() => {
  const C = typeof Core !== 'undefined' ? Core : require('./core.js');
  const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const TAGS = ['Alcool', 'Masă târzie', 'Nas înfundat', 'Medicament schimbat', 'CPAP folosit', 'Durere de cap'];
  // What may leave the page: computed results only. No raw signal, no night name, no free text.
  const pack = n => ({ id: n.id, key: n.key, date: n.date, start: n.start, scored: n.scored, usable: n.usable, H: n.H, odi: n.odi, rate: n.rate, hours: n.hours, cnt: n.cnt, share: n.share, low: n.low, min: n.min, hrAvg: n.hrAvg, drops: n.events.length, top: C.top(n, 5), topBack: C.top(n, 5, 'spate'), topSide: C.top(n, 5, 'lateral') });
  // Signs that need a doctor or 112 now. The forum checks new posts with the same rule.
  function danger(q) {
    const s = plain(q);
    if (/\bvolan|\bsofez|\bsofat|\bconduc\b|adorm (cand|la|in)|sufoc|lesin|nu pot (sa )?respir|durer\w* (in|de|la) piept|112/.test(s)) return 'Dacă te sufoci, ai dureri în piept sau nu poți respira acum, sună la 112. Dacă adormi la volan sau te trezești sufocându-te, mergi la medic indiferent de cifrele de aici și nu conduce când ești somnoros.';
    return null;
  }
  function guard(q) {
    const s = plain(q), d = danger(q); if (d) return d;
    if (/diagnostic|(am|sufar de|este|e|inseamna) (cumva )?(apnee|apneea)|sunt bolnav/.test(s)) return 'Nu pot spune dacă ai apnee. Pot arăta semnale care merită un consult, iar diagnosticul îl pune medicul după o investigație de somn.';
    if (/tratament|pastil|\bdoz[ae]|medicament\w* (sa|pentru|ar)|ce (sa )?iau|(sa|pot) (opresc|renunt|schimb|incep).*(cpap|medicament|aparat)/.test(s)) return 'Nu pot recomanda sau schimba un tratament. Discută cu medicul înainte să începi, să oprești sau să modifici ceva, inclusiv CPAP.';
    return null;
  }
  const nums = s => (String(s).replace(/spo2/gi, '').match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.')));
  // Every number in an answer has to exist in a tool result, in the question, or in the published rule.
  function numbersOk(text, sources, q = '') {
    const ok = new Set([C.RULE.drop, C.RULE.seconds, 2]); nums(q).forEach(n => ok.add(n));
    const walk = v => { if (typeof v === 'number') { const a = Math.abs(v); ok.add(Math.round(a * 10) / 10); ok.add(Math.round(a)); } else if (typeof v === 'string') nums(v).forEach(n => ok.add(n)); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    sources.forEach(walk); const bad = nums(text).filter(n => !ok.has(n)); return { ok: !bad.length, bad };
  }
  // Last check on model text: no verdict about the person, either way.
  const verdict = t => /(?<!daca )\b(nu )?(ai|suferi de|aveti|sufera de) (o )?(forma \w+ de )?(apnee|apneea)|diagnosticul (tau )?este|esti (bolnav|sanatos)|nu (trebuie|e nevoie) sa mergi la medic/.test(plain(t));
  const D = { type: 'string', description: 'Evening the night started, YYYY-MM-DD. Use a date from the list of nights.' };
  const def = (name, description, properties) => ({ name, description, input_schema: { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }, strict: true });
  const DEFS = [
    def('getNightSummary', 'Computed results for one night: drops, drops per hour, rate in each position, lowest estimated oxygen, pulse. Use for questions about a single night.', { date: D }),
    def('compareNights', 'Compares two nights at the same share of time on the back, so a change of position does not hide a change in breathing. Use for "better or worse", "did it change".', { dateA: D, dateB: D, backPercent: { type: ['number', 'null'], description: 'Share of time on the back to apply to both nights, 0-100. null uses the share of night A.' } }),
    def('listEvents', 'The deepest oxygen drops of one night, with time, position, lowest value and duration.', { date: D, position: { type: 'string', enum: ['any', 'back', 'side'] } }),
    def('getTrend', 'Direction over the last nights, observed and position-adjusted, and whether it is clear or could be chance.', { nights: { type: 'integer', enum: [7, 14, 30] } }),
    def('getPositions', 'Drops per hour on the back and on the side, added up over all usable nights, and whether the gap is clear. Use for questions about which position is worse.', {}),
    def('getSignalQuality', 'How many hours of a night had a usable signal and whether it can be scored. Use for questions about trust in a night.', { date: D }),
    def('getRiskProfile', 'STOP-BANG questionnaire score, if the person filled it in.', {}),
    def('addJournalEntry', 'Proposes a journal entry for a night. The person sees a card and has to approve it; nothing is saved before that.', { date: D, tags: { type: 'array', items: { type: 'string', enum: TAGS } }, tiredness: { type: 'integer', enum: [1, 2, 3, 4, 5] } }),
    def('createDoctorReport', 'Proposes a one-page report for a doctor. The person sees a card and has to approve it.', { from: D, to: D })
  ];
  const r1 = C.r1, rr = n => ({ spate: r1(n.rate.spate), lateral: r1(n.rate.lateral) });
  // ctx: { nights: [pack], risk: [0|1]*8 | null }. Returns { result, card }. Throws with a readable message.
  function run(name, a, ctx) {
    const N = ctx.nights, at = k => { const n = N.findLast(x => x.key === k); if (!n) throw Error('Nu există o noapte înregistrată la data ' + k + '.'); return n; };
    if (name === 'getNightSummary') { const n = at(a.date), result = { date: n.date, scored: n.scored, usableHours: r1(n.usable), drops: n.drops, perHour: r1(n.odi), ratePerHourByPosition: rr(n), backPercent: n.share == null ? null : Math.round(n.share * 100), lowestOxygenEstimated: n.min == null ? null : Math.round(n.min), minutesBelow90: r1(n.low), averagePulse: n.hrAvg == null ? null : Math.round(n.hrAvg) }; return { result, card: { card: 'NightSummary', props: { date: n.date, usableHours: n.usable, drops: n.drops, perHour: n.odi, lowest: n.min } } }; }
    if (name === 'compareNights') { const x = at(a.dateA), y = at(a.dateB), p = a.backPercent, c = C.compare(x, y, p == null ? undefined : Math.max(0, Math.min(100, p)) / 100); if (!c.ok) return { result: { comparable: false, reason: c.reason } }; return { result: { comparable: true, dateA: x.date, dateB: y.date, observedA: r1(x.odi), observedB: r1(y.odi), rateA: rr(x), rateB: rr(y), backPercentA: Math.round(x.share * 100), backPercentB: Math.round(y.share * 100), appliedBackPercent: Math.round(c.share * 100), adjustedA: r1(c.a), adjustedB: r1(c.b), changePercent: c.pct, confidenceFromTwoNights: c.sure }, card: { card: 'PositionCompare', props: { dateA: x.date, dateB: y.date, rateA: x.rate, rateB: y.rate, adjustedA: c.a, adjustedB: c.b } } }; }
    if (name === 'listEvents') { const n = at(a.date), ev = a.position === 'back' ? n.topBack : a.position === 'side' ? n.topSide : n.top; return { result: { date: n.date, events: ev }, card: ev.length ? { card: 'EventList', props: { date: n.date, events: ev } } : undefined }; }
    if (name === 'getTrend') { const L = N.slice(-a.nights), b = L.find(n => !C.why(n)), t = C.trend(L, b ? b.share : null), f = t.pts.filter(p => p.adj != null); return { result: { nightsShown: L.length, nightsUsed: t.used, enough: t.used >= 5, direction: t.used < 5 ? 'not enough nights' : t.dir > 0 ? 'rising' : t.dir < 0 ? 'falling' : 'no clear change', firstAdjusted: f.length ? r1(f[0].adj) : null, lastAdjusted: f.length ? r1(f[f.length - 1].adj) : null, firstObserved: f.length ? r1(f[0].obs) : null, lastObserved: f.length ? r1(f[f.length - 1].obs) : null }, card: L.length > 1 ? { card: 'TrendChart', props: { nights: L.length } } : undefined }; }
    if (name === 'getPositions') { const p = C.positions(N), x = k => ({ perHour: r1(p[k].rate), hours: r1(p[k].h), drops: p[k].c, enough: p[k].enough }); return { result: { nightsUsed: p.used.length, enough: p.ready, back: x('back'), side: x('side'), clearGap: !!p.dir, timesMoreOften: r1(p.ratio) }, card: p.ready ? { card: 'PositionRates', props: { nights: p.used.length, back: p.back.rate, side: p.side.rate } } : undefined }; }
    if (name === 'getSignalQuality') { const n = at(a.date); return { result: { date: n.date, usableHours: r1(n.usable), totalHours: r1(n.H), enoughToScore: n.scored, minimumHours: C.RULE.minUsable, calibrated: false }, card: { card: 'SignalQuality', props: { date: n.date, usableHours: n.usable, totalHours: n.H } } }; }
    if (name === 'getRiskProfile') { if (!ctx.risk) return { result: { filledIn: false } }; const s = ctx.risk.reduce((x, y) => x + (y ? 1 : 0), 0), level = s < 3 ? 'scăzut' : s < 5 ? 'intermediar' : 'ridicat'; return { result: { filledIn: true, score: s, outOf: 8, level }, card: { card: 'RiskScore', props: { score: s, level } } }; }
    if (name === 'addJournalEntry') { const n = at(a.date), tags = (a.tags || []).filter(t => TAGS.includes(t)), e = Math.max(1, Math.min(5, a.tiredness | 0 || 3)); return { result: { shownForApproval: true, saved: false }, card: { card: 'Confirm', props: { title: 'Adaugi în jurnal?', detail: `Noaptea de ${n.date}: ${tags.join(', ') || 'nimic special'}, oboseală ${e} din 5.`, action: 'Salvează', run: { type: 'journal', key: n.key, tags, tiredness: e } } } }; }
    if (name === 'createDoctorReport') { const x = at(a.from), y = at(a.to), [p, q] = x.start <= y.start ? [x, y] : [y, x]; return { result: { shownForApproval: true, created: false }, card: { card: 'Confirm', props: { title: 'Pregătești raportul?', detail: `O pagină cu nopțile ${p.date} – ${q.date}: rate pe poziții, evoluție, metodă și limite. Nu se trimite nicăieri.`, action: 'Deschide raportul', run: { type: 'report', from: p.id, to: q.id } } } }; }
    throw Error('Funcție necunoscută.');
  }
  return { TAGS, DEFS, pack, guard, danger, verdict, numbersOk, run, plain };
})();
if (typeof module !== 'undefined') module.exports = Tools;
