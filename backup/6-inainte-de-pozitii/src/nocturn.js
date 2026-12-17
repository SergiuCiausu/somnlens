function HOME(el) {
  el.innerHTML = `<div class="noc"><div class="lft">${KPIS()}</div>
  <div class="hub"><div class="core" data-slot="nocturn-core"><canvas aria-hidden="true"></canvas></div><h1>Media ta a scăzut. Ratele pe poziții au crescut.</h1><p>Am comparat noaptea de ${B.date} cu cea de ${A.date}. Întreabă-mă ce s-a schimbat.</p><div class="chatbox"></div></div>
  <div><div class="card"><div class="ch"><h3>Unde te situezi</h3></div><b class="big">${f(B.odi)}–${f(adj(B, REF))}<small>/h</small></b>${band([B.odi, adj(B, REF)])}<p class="sm">De la observat la ajustat. Categoriile sunt definite pentru AHI, deci sunt orientative.</p></div>
  <div class="card"><h3>14 nopți</h3><div data-t></div><button class="btn" data-go="tendinte">Vezi tendințele ${I('right', 15)}</button></div>
  <div class="card"><h3>Noaptea asta</h3>${[['dispozitiv', 'chip', 'Verifică senzorul'], ['jurnal', 'book', 'Completează jurnalul'], ['rapoarte', 'file', 'Deschide raportul']].map(r => `<a class="step" href="#${r[0]}">${I(r[1])}<span>${r[2]}</span>${I('chev', 16)}</a>`).join('')}</div></div></div>`;
  const c = $('.core', el); Art.slot(c); Art.orb($('canvas', c), 1, { px: 660 }); trendChart($('[data-t]', el), { h: 190 }); assistant($('.chatbox', el), { chips: 4, first: 0 });
}
boot();
