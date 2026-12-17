/* Sensor: Web Serial or the labelled simulation, both through Core.Proc */
const Dev = {
  state: 'off', port: null, proc: null, rec: null, okFor: 0, subs: new Set(), kind: null,
  get can() { return 'serial' in navigator; }, on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); }, emit() { this.subs.forEach(s => s()); },
  fresh() { this.proc = Core.Proc(this.kind === 'sim' ? { side: [-1, 0, 0] } : { cal: S.cal || undefined, side: S.cal && S.side || undefined }); this.lastSec = 0; },
  feed(line) { if (!this.proc.push(line, performance.now())) return; const L = this.proc.live; if (L.sec && L.sec !== this.lastSec) { this.lastSec = L.sec; this.okFor = L.contact === 'ok' ? this.okFor + 1 : 0; this.emit(); } },
  async connect() {
    this.err = null; try { this.port = await navigator.serial.requestPort(); await this.port.open({ baudRate: 115200, bufferSize: 16384 }); } catch (e) { if (e.name === 'NotFoundError') return; this.err = e.name === 'InvalidStateError' || e.name === 'NetworkError' ? 'Portul este ocupat. Închide Serial Monitor din Arduino și încearcă din nou.' : 'Conexiunea nu a pornit. Verifică să fie un cablu USB de date.'; this.emit(); return; }
    // A cable put back during the night: the first part is saved as its own night, the rest is recorded as another.
    const cut = this.rec && this.build(); this.kind = 'sensor'; this.state = 'live'; this.okFor = 0; this.fresh(); if (cut) { this.rec = { id: 'rec' + Date.now().toString(36), start: Date.now() }; if (cut.spo2.length >= 60) await S.add({ ...cut, source: 'sensor' }); else await DB.del(cut.id); } this.emit(); this.read();
  },
  async read() {
    const dec = new TextDecoder(); let buf = ''; const port = this.port;
    try { while (port.readable && this.port === port) { this.reader = port.readable.getReader(); try { for (; ;) { const { value, done } = await this.reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); const L = buf.split('\n'); buf = L.pop().slice(-400); L.forEach(l => this.feed(l)); } } finally { this.reader.releaseLock(); } if (this.closing) break; } } catch { }
    if (!this.closing) { this.state = 'lost'; this.err = this.rec ? 'Cablul s-a deconectat. Ce s-a înregistrat până acum este salvat.' : 'Senzorul s-a deconectat.'; if (this.rec) await this.save(true); this.port = null; this.emit(); }
  },
  simulate() { this.kind = 'sim'; this.state = 'live'; this.okFor = 0; this.err = null; this.fresh(); const n = Core.analyse(Core.demo()[13]), e = n.events.find(x => x.p === 'spate'), g = Core.board(n, e.start - 45, n.n); const t0 = performance.now(); let k = 0; this.timer = setInterval(() => { const due = (performance.now() - t0) / 20; while (k < due) { k++; this.feed(g.next().value); } }, 100); this.emit(); },
  async close() { this.closing = true; clearInterval(this.timer); try { await this.reader?.cancel(); await this.port?.close(); } catch { } this.port = null; this.closing = false; this.state = 'off'; this.kind = null; this.emit(); },
  async start() { this.fresh(); this.rec = { id: 'rec' + Date.now().toString(36), start: Date.now() }; try { this.lock = await navigator.wakeLock?.request('screen'); } catch { } this.auto = setInterval(() => this.save(true), 30000); this.emit(); },
  build() { const r = this.proc.record(this.rec.start, this.kind), k = S.offset; if (k && this.kind === 'sensor') for (let i = 0; i < r.spo2.length; i++) r.spo2[i] = Math.min(100, r.spo2[i] + k); return { ...r, id: this.rec.id }; },
  async save(open) { if (this.rec && this.kind === 'sensor' && this.proc.live.sec > 30) await DB.put({ ...this.build(), open }); },
  async stop() { const r = this.build(); clearInterval(this.auto); this.lock?.release?.(); const id = this.rec.id; this.rec = null; this.emit(); if (r.spo2.length < 60) { await DB.del(id); return null; } return S.add(r); }
};
addEventListener('beforeunload', e => { if (Dev.rec) { Dev.save(true); e.preventDefault(); } });
document.addEventListener('visibilitychange', async () => { if (Dev.rec && !document.hidden) try { Dev.lock = await navigator.wakeLock?.request('screen'); } catch { } });
