$('[data-logo]').innerHTML = LOGO + '<b>SomnLens</b>'; const tp = $('.top'); addEventListener('scroll', () => tp.classList.toggle('on', scrollY > 10), { passive: true });
Art.slot($('.globe')); Art.orb($('.globe canvas'), 2, { px: 760 }); Art.pod($('.hw canvas'), { px: 620 });
$('.beam').innerHTML = [...Array(16)].map((_, i) => `<i style="left:${4 + i * 6}%;--d:${(1.6 + (i * 37 % 17) / 8).toFixed(2)}s;--o:-${(i * 53 % 29) / 10}s;${Art.still ? `top:${i * 31 % 70}%` : ''}"></i>`).join('');
lanes($('[data-l]'), B); posLab($('[data-p]')); trendChart($('[data-t]'), { h: 280 }); renderCard(ANSWERS[2].c(), $('[data-g]'));
$('[data-h]').innerHTML = [['drop', 'MAX30102, pe deget', 'Oxigen estimat și puls, din lumină roșie și infraroșie'], ['layers', 'MPU6050, pe piept', 'Poziția corpului și mișcarea respirației'], ['chip', 'ESP32', 'Trimite semnalul brut, iar analiza rulează pe laptop']].map(r => `<li>${I(r[0])}<span><b>${r[1]}</b>${r[2]}</span></li>`).join('');
