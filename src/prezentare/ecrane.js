(() => {
  const stage = document.getElementById('stage'), fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${k}) translate(-50%,-50%)`; }; fit(); addEventListener('resize', fit);
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Enter' && !e.target.closest('a')) document.querySelector('.open').click(); else if (['ArrowLeft', 'PageUp', 'Escape'].includes(e.key)) location.href = document.querySelector('.logo').href; else if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  });
  setTimeout(() => Art.mountains(document.querySelector('[data-peaks]'), { w: 1300, h: 640, hor: .6, scale: 54, cam: 17, seed: 7, pal: { lit: [255, 178, 172], mid: [158, 116, 210], dark: [62, 58, 148], fog: [206, 192, 244] } }), 60);
})();
