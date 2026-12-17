/* Profil: everything that is not in the bar, and the Apple Health screen shared with the first run */
const HROWS = [['bed', 'Somn', '#6a5be0'], ['heart', 'Puls', '#e0485f'], ['drop', 'Oxigen în sânge', '#2f9fc4']];
const healthHtml = on => `<div class="hk"><div class="hkp" aria-hidden="true"><i class="hks"></i><div>${HROWS.map(([ic, l, c]) => `<p><span style="color:${c}">${I(ic, 22)}</span>${l}<em class="${on ? 'on' : ''}"></em></p>`).join('')}</div></div><h1 tabindex="-1">Apple Health</h1><p>Conectează Apple Health ca să aduci somnul, pulsul și oxigenul pe care le ai deja pe telefon.</p><p class="sm">Prototip: conectarea este simulată. Nu citim date din Apple Health.</p></div>`;
async function healthOn(el) { for (const x of $$('.hkp em', el)) { x.classList.add('on'); if (!Art.still) await wait(220); } S.hk = true; if (!DEMO) DB.set('hk', true); if (!Art.still) await wait(350); }
Object.assign(Pages, {
  profil: { t: 'Profil', i: 'user', r: el => {
    const go = (k, ic, h, p) => `<a class="step" href="#${k}">${I(ic)}<span><b>${h}</b>${p}</span>${I('chev', 16)}</a>`, n = S.mine.length + S.sl.length, r = S.risk?.reduce((a, b) => a + b, 0);
    el.innerHTML = head('Profil', 'Sănătate, conexiuni și datele tale') + `<div class="g2"><section class="card"><h3>Sănătate</h3><div>${go('risc', 'shield', 'Profil de risc', S.risk ? `STOP-BANG: ${r} din 8` : 'Opt întrebări scurte')}${go('rapoarte', 'file', 'Raport pentru medic', 'O pagină, de tipărit sau salvat')}</div></section>
      <section class="card"><h3>Conexiuni</h3><div>${go('dispozitiv', 'chip', 'Dispozitiv', Dev.state === 'live' ? Dev.kind === 'sim' ? 'Simulare pornită' : 'Senzor conectat' : 'Niciun senzor conectat')}${go('sanatate', 'heart', 'Apple Health', S.hk ? 'Pornit, simulat' : 'Neconectat')}</div></section>
      <section class="card"><h3>Datele mele</h3>${seg('set', [['mine', 'Ale mele'], ['demo', 'Demo']], S.set)}<p class="sm">${n === 1 ? 'O noapte salvată' : n ? n + ' nopți salvate' : 'Nicio noapte salvată'} în acest browser${DB.safe ? '' : DEMO ? '. În modul de prezentare nu se salvează nimic' : '. Browserul blochează salvarea, deci se pierd la închidere'}. Poți exporta sau șterge tot, oricând.</p><div class="row"><button type="button" class="btn" data-import>${I('plus', 15)} Importă o noapte</button><button type="button" class="btn" data-expall>Exportă tot</button><button type="button" class="btn" data-wipe>Șterge tot</button></div></section>
      <section class="card"><h3>Despre</h3><p>SomnLens arată semnale care merită verificate. Nu pune un diagnostic, iar o noapte liniștită nu exclude apneea.</p><div>${go('sus', 'layers', 'Pagina de prezentare', 'Cum funcționează SomnLens')}</div></section></div>`;
    $$('[data-set]', el).forEach(b => b.onclick = async () => { await S.use(b.dataset.set); nav('profil', true); toast(S.set === 'demo' ? 'Vezi nopțile demo, simulate.' : 'Vezi nopțile tale.'); });
    $('[data-expall]', el).onclick = () => dl(`somnlens-export-${C1.key(Date.now())}.json`, JSON.stringify({ app: 'SomnLens', set: S.set, risk: S.risk, jurnal: S.j, cronometru: S.sl.map(z => ({ from: new Date(z.from).toISOString(), to: new Date(z.to).toISOString() })), forum: S.fr, nights: S.nights.map(n => ({ start: new Date(n.start).toISOString(), source: n.source, name: n.name, csv: C1.toCSV(n) })) }), 'application/json');
    $('[data-wipe]', el).onclick = async () => {
      if (Dev.rec || Sleep.on) return toast('Oprește întâi cronometrul.');
      if (!await dialog('Ștergi tot?', `<p>Se șterg ${n === 1 ? 'o noapte' : n + ' nopți'}, jurnalul, profilul de risc, postările tale și setările din acest browser. Acțiunea nu poate fi anulată.</p>`, 'Șterge tot', true)) return;
      await DB.wipe(); Object.assign(S, { mine: [], jr: {}, risk: null, cal: null, side: null, offset: 0, ai: false, notes: '', seen: false, rep: null, sl: [], slp: null, hk: false, fr: { posts: [], likes: {}, saved: {}, replies: {} } }); await S.use('mine'); toast('Totul a fost șters.'); nav('start');
    };
  } },
  sanatate: { t: 'Apple Health', p: 'profil', r: el => {
    el.innerHTML = `${bk0()}<section class="card hkc">${healthHtml(S.hk)}<button type="button" class="btn pri go0" data-hk>${S.hk ? 'Oprește' : 'Activează'}</button></section>`;
    $('[data-hk]', el).onclick = async e => { const b = e.currentTarget; b.disabled = true; if (S.hk) { S.hk = false; if (!DEMO) DB.set('hk', false); } else await healthOn(el); if (b.isConnected) nav('profil'); };
  } }
});
