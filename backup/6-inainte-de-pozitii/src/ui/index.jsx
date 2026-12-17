import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Trend, Lanes, Ridge, Bars, Nights } from './charts.jsx';
import { Donut, PosSound, Share, SoundNights } from './sleep.jsx';
import { Story } from './story.jsx';
import { Raw, Sound } from './waves.jsx';

const kinds = { Trend, Lanes, Ridge, Bars, Nights, Sound, Raw, Donut, PosSound, Share, SoundNights };
// One element for every chart. It measures itself, redraws when its width changes and cleans up when its page is replaced.
let made = 0;   // every chart is its own React root, so each needs its own id prefix
class SlChart extends HTMLElement {
  static observedAttributes = ['data-p'];
  connectedCallback() {
    this.style.display = 'block'; this.ro ||= new ResizeObserver(() => { if (this.clientWidth !== this.w) this.draw(); }); this.ro.observe(this); this.draw();
  }
  disconnectedCallback() { queueMicrotask(() => { if (this.isConnected) return; this.ro.disconnect(); this.root?.unmount(); this.root = null; this.w = 0; }); }
  attributeChangedCallback() { if (this.isConnected) this.draw(); }
  set(kind, props) { this.dataset.k = kind; this.props = props; if (this.isConnected) this.draw(); return this; }
  draw() {
    const K = kinds[this.dataset.k], W = this.clientWidth; if (!K || !W) return; this.w = W;
    const p = this.props || JSON.parse(this.dataset.p || 'null'); if (!p) return;
    // React may not be re-entered while it is committing, so a chart created there waits one step.
    this.root ||= createRoot(this, { identifierPrefix: 'c' + ++made }); flushSync(() => this.root.render(<K {...p} W={W} />));
  }
}
customElements.define('sl-chart', SlChart);

export const mount = (el, kind, props) => { let c = el.firstElementChild; if (c?.tagName !== 'SL-CHART') { c = document.createElement('sl-chart'); el.replaceChildren(c); } return c.set(kind, props); };
// For charts written inside an HTML string.
export const html = (kind, props) => `<sl-chart data-k="${kind}" data-p="${JSON.stringify(props).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}"></sl-chart>`;
export { story } from './story.jsx';
export { terrain } from './terrain.js';
