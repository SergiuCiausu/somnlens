(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], body = document.body, stage = $('#stage'), film = $('.film'), video = $('video');
  const PAL = { day: { lit: [255, 178, 172], mid: [158, 116, 210], dark: [62, 58, 148], fog: [206, 192, 244] }, night: { lit: [150, 104, 190], mid: [72, 56, 140], dark: [20, 20, 62], fog: [42, 33, 96] } };
  let slides = $$('.s').filter(s => !('opt' in s.dataset)), cur = -1, t0 = 0, bed = null;
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${k}) translate(-50%,-50%)`; }; fit(); addEventListener('resize', fit);

  // The cover is slide 0, so the other slides keep their numbers in the counter and in the address.
  const count = () => $('#count').textContent = `${cur} / ${slides.length - 1}`;
  let was;
  // Going from the cover to the first slide keeps the animation running, without a restart.
  const sleep = () => { if (!bed) return; const s = body.dataset.s, on = ['cover', 'hook', 'gets'].includes(s); if (on && !(s === 'hook' && was === 'cover')) bed.seek(0); on && !Art.still ? bed.play() : bed.pause(); };
  function go(i) {
    i = Math.max(0, Math.min(slides.length - 1, i)); if (i === cur) return; if (cur >= 0 && !t0) t0 = performance.now();
    cur = i; const s = slides[i]; $$('.s').forEach(x => { x.classList.toggle('on', x === s); x.inert = x !== s; });
    body.classList.toggle('day', s.classList.contains('day')); was = body.dataset.s; body.dataset.s = s.classList[1]; count(); history.replaceState(null, '', '#' + i);
    if (s === film) { video.currentTime = 0; video.play().catch(() => { video.muted = true; video.play(); }); } else video.pause();
    sleep(); $('#notes p').textContent = s.dataset.note;
  }
  // The film is a separate file. Its slide exists only when video.mp4 is next to this page.
  const addFilm = () => { if (slides.includes(film)) return; const at = slides[cur]; slides = $$('.s'); cur = slides.indexOf(at); count(); };
  video.readyState ? addFilm() : video.addEventListener('loadedmetadata', addFilm);

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key, s = slides[cur];
    if (k === ' ' && s === film) video.paused ? video.play() : video.pause();
    else if (['ArrowRight', 'PageDown', ' '].includes(k)) go(cur + 1); else if (['ArrowLeft', 'PageUp'].includes(k)) go(cur - 1); else if (k === 'Home') go(0); else if (k === 'End') go(slides.length - 1);
    else if (k === 'Enter') { if (!s.classList.contains('demo') || e.target.closest('a')) return; $('.open').click(); }
    else if (k.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    else if (k.toLowerCase() === 'n') $('#notes').hidden = !$('#notes').hidden; else return;
    e.preventDefault();
  });
  addEventListener('click', e => { if (!e.target.closest('a,#notes,video')) go(cur + 1); });
  const mm = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  setInterval(() => { if (cur < 0 || $('#notes').hidden) return; $('#notes b').textContent = mm(t0 ? (performance.now() - t0) / 1000 : 0); $('#notes span').textContent = `ținta la final de slide: ${mm(slides.slice(0, cur + 1).reduce((a, s) => a + +s.dataset.t, 0))}`; }, 250);

  $$('[data-dots]').forEach(x => x.innerHTML = Array.from({ length: 100 }, (_, i) => `<i${i < +x.dataset.dots ? '' : ' class="ok"'}></i>`).join(''));
  go(+location.hash.slice(1) || 0);
  setTimeout(() => {
    $$('[data-peaks]').forEach(c => Art.mountains(c, { w: 1300, h: 640, hor: .6, scale: 54, cam: 17, seed: 7, pal: PAL[c.dataset.peaks] }));
    // 7 drops on the back for 2 on the side: the same ratio as the demo nights, 3,5 to 1
    try { bed = Sleep3D.mount($('#sleeper'), { positions: [{ p: 'spate', from: 0, to: 100 }, { p: 'stânga', from: 100, to: 200 }], duration: 200, start: 0, drops: [12, 25, 38, 51, 64, 77, 90, 130, 170], play: 14, onTime: (t, p) => { if (body.dataset.pos !== p) body.dataset.pos = p; } }); sleep(); } catch (e) { console.warn('Sleep3D', e.message); }
  }, 60);
})();
