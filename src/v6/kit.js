const I = (() => {
  const p = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.500 10.500z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    spark: '<path d="M12 3l1.900 5.600L19.500 10.500l-5.600 1.900L12 18l-1.900-5.600L4.500 10.500l5.600-1.900zM19 16v4M17 18h4"/>',
    file: '<path d="M14 3H6.500A1.500 1.500 0 0 0 5 4.500v15A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V8zM14 3v5h5M9 13h6M9 17h4"/>',
    book: '<path d="M5 4.500A1.500 1.500 0 0 1 6.500 3H19v18H6.500A1.500 1.500 0 0 1 5 19.500zM5 18h14M9 7h6"/>',
    shield: '<path d="M12 3l8 3v6c0 4.500-3.300 7.800-8 9-4.700-1.200-8-4.500-8-9V6zM9 12l2 2 4-4"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.200-4 4.400-6 8-6s6.800 2 8 6"/>', chat: '<path d="M20 12a7.500 7.500 0 0 1-7.500 7.500H5l1.800-2.800A7.500 7.500 0 1 1 20 12zM9 11h7M9 14.500h4"/>', bars: '<path d="M5 20v-6M12 20V5M19 20V10"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 10h16M8 3v4M16 3v4"/>', save: '<path d="M7 4h10v16l-5-4-5 4z"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', pause: '<path d="M8 5v14M16 5v14"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M4 12l5 5L20 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>', code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/>', print: '<path d="M7 8V3h10v5M7 17H4V9.500A1.500 1.500 0 0 1 5.500 8h13A1.500 1.500 0 0 1 20 9.500V17h-3M7 14h10v7H7z"/>',
    heart: '<path d="M12 20s-8-4.800-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.200 12 20 12 20z"/>', drop: '<path d="M12 3s6.500 6.700 6.500 11a6.500 6.500 0 0 1-13 0C5.500 9.700 12 3 12 3z"/>',
    wave: '<path d="M3 12h3l2-6 4 13 3-9 2 4h4"/>', bed: '<path d="M3 18v-6h18v6M3 15h18M5 12V7.500A1.500 1.500 0 0 1 6.500 6h11A1.500 1.500 0 0 1 19 7.500V12M8 12v-2h8v2"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 4l9 16H3zM12 10v4M12 17v.1"/>', more: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', plus: '<path d="M12 5v14M5 12h14"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', play: '<path d="M7 4l13 8-13 8z"/>'
  };
  return (n, s = 18) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p[n] || ''}</svg>`;
})();
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOGO = `<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.500" fill="none" stroke="currentColor" stroke-width="1.500" opacity=".35"/><path d="M3 13h5c2 0 2.500 7 5 7s3-12 5.500-12 2 5 4 5H25" fill="none" stroke="var(--coral)" stroke-width="2.200" stroke-linecap="round"/></svg>`;
const Tip = (() => { let t; return { show(x, y, h) { t ||= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tip' })); t.innerHTML = h; t.style.opacity = 1; const r = t.getBoundingClientRect(); t.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, this.touch ? x - r.width / 2 : x + 14))}px,${Math.max(8, y - r.height - (this.touch ? 52 : 12))}px)`; }, hide() { if (t) t.style.opacity = 0; } }; })();
// Slide a finger along a chart to read it. Vertical moves still scroll the page (touch-action: pan-y), which cancels the reading.
function scrub(el) { const fin = e => Tip.touch && el.onpointerleave(e); el.onpointerenter = e => { Tip.touch = e.pointerType === 'touch'; }; el.onpointerdown = e => el.onpointermove(e); el.onpointerup = fin; el.onpointercancel = fin; }
// draw(width) returns [kind, props] for a React chart. It runs again when the width changes.
function chart(el, draw) { el._draw = draw; if (el._ro) { el._go(true); return; } let w = 0; el._go = force => { if (!el.isConnected) return; const n = el.clientWidth; if (n && (force || n !== w)) { w = n; const r = el._draw(n); r ? UI.mount(el, ...r) : el.replaceChildren(); } }; el._ro = new ResizeObserver(() => el._go()); el._ro.observe(el); el._go(); }
