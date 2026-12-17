/* Forum: invented example posts from data/forum.json, plus what the person writes. Nothing leaves the browser. */
const TOPICS = ['Prima noapte', 'Mască și CPAP', 'Poziții', 'Partener', 'Diagnostic', 'Oboseală'];
const Forum = {
  tab: 'pop', q: '', open: null,
  get all() { return [...S.fr.posts, ...Data.forum]; }, by(id) { return this.all.find(p => p.id === id); },
  save() { return DB.set('forum', S.fr); }, likes: p => p.likes + (S.fr.likes[p.id] ? 1 : 0), replies: p => [...p.replies, ...(S.fr.replies[p.id] || [])],
  day: p => p.at ? Math.max(0, Math.round((new Date().setHours(0, 0, 0, 0) - new Date(p.at).setHours(0, 0, 0, 0)) / 864e5)) : p.ago,
  list() {
    const plain = Tools.plain, w = plain(this.q.trim()), L = this.all.filter(p => (this.tab !== 'sav' || S.fr.saved[p.id]) && (this.tab !== 'my' || p.mine) && (!w || plain([p.text, p.topic, p.nick].join(' ')).includes(w)));
    return L.sort((a, b) => this.tab === 'pop' ? this.likes(b) - this.likes(a) : this.day(a) - this.day(b) || (b.at || 0) - (a.at || 0));
  }
};
// A face per nickname, always the same one.
function face(nick) {
  const h = [...nick].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), bg = ['#8ea4f5', '#e58bad', '#7cc3cf', '#b79be6', '#e6b56d'][h % 5], ear = ['<path d="M11 17L13 8l7 5zM29 17L27 8l-7 5z"/>', '<circle cx="12" cy="13" r="4"/><circle cx="28" cy="13" r="4"/>', '<path d="M14 15L12 5q4 1 5 8zM26 15l2-10q-4 1-5 8z"/>'][(h >> 3) % 3];
  return `<svg class="fc" width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${bg}"/><g fill="#fff">${ear}<ellipse cx="20" cy="22" rx="11" ry="10"/></g><g fill="#2a2d5c"><circle cx="16" cy="21" r="1.500"/><circle cx="24" cy="21" r="1.500"/><path d="M18.500 25h3l-1.500 1.800z"/></g></svg>`;
}
const ago = d => d === 0 ? 'Azi' : d === 1 ? 'Ieri' : `Acum ${d} zile`, nrep = k => k === 1 ? 'un răspuns' : `${k} ${k % 100 > 0 && k % 100 < 20 || !k ? '' : 'de '}răspunsuri`;
const post = (p, full) => {
  const k = Forum.replies(p).length, talk = `${I('chat', 21)}<b>${k}</b>`;
  return `<article class="card po"><div class="pob">${face(p.nick)}<div><b>${esc(p.nick)}</b><span>${ago(Forum.day(p))}${p.mine ? '' : ' · exemplu'}</span></div>${p.mine ? `<button type="button" class="btn" data-rm="${p.id}">Șterge</button>` : ''}</div>${full ? `<p class="nw">${esc(p.text)}</p>` : `<a class="pot nw" href="#postare" data-po="${p.id}">${esc(p.text)}</a>`}<span class="pill">${esc(p.topic)}</span><div class="poa"><button type="button" data-like="${p.id}" aria-pressed="${!!S.fr.likes[p.id]}" aria-label="Apreciază">${I('heart', 21)}<b>${Forum.likes(p)}</b></button>${full ? `<span>${talk}</span>` : `<a href="#postare" data-po="${p.id}" aria-label="Vezi ${nrep(k)}">${talk}</a>`}<button type="button" data-save="${p.id}" aria-pressed="${!!S.fr.saved[p.id]}" aria-label="Salvează">${I('save', 21)}</button></div></article>`;
};
function bindPosts(el, re) {
  $$('[data-po]', el).forEach(a => a.onclick = () => { Forum.open = a.dataset.po; });
  for (const [k, box] of [['like', 'likes'], ['save', 'saved']]) $$(`[data-${k}]`, el).forEach(b => b.onclick = () => {
    const id = b.dataset[k], on = !S.fr[box][id]; if (on) S.fr[box][id] = 1; else delete S.fr[box][id]; Forum.save();
    b.setAttribute('aria-pressed', on); const n = $('b', b); if (n) n.textContent = Forum.likes(Forum.by(id)); if (k === 'save' && Forum.tab === 'sav') re?.();
  });
  $$('[data-rm]', el).forEach(b => b.onclick = async () => { if (!await dialog('Ștergi postarea?', '<p>Dispare din acest browser.</p>', 'Șterge', true)) return; const id = b.dataset.rm; S.fr.posts = S.fr.posts.filter(p => p.id !== id); delete S.fr.likes[id]; delete S.fr.saved[id]; delete S.fr.replies[id]; await Forum.save(); nav('forum', true); });
}
// A post that mentions a danger sign gets the same answer Lens AI gives.
const danger = t => { const d = Tools.danger(t); if (d) sheet(`<h3>Înainte de orice</h3><p>${d}</p>`); };
Object.assign(Pages, {
  forum: { t: 'Forum', i: 'chat', r: el => {
    el.innerHTML = head('Forum', 'Întrebări și povești despre somn') + `<div class="fo"><label class="srch">${I('search', 18)}<input type="search" placeholder="Caută în postări" aria-label="Caută în postări" value="${esc(Forum.q)}"></label><div class="chips fch" role="group" aria-label="Filtru">${[['pop', 'Populare'], ['new', 'Noi'], ['sav', 'Salvate'], ['my', 'Postările mele']].map(([k, l]) => `<button type="button" class="chip" data-tab="${k}">${l}</button>`).join('')}</div><p class="sm">Prototip: exemplele sunt inventate, iar ce scrii rămâne doar în acest browser. Nu înlocuiește medicul.</p><div class="stack" data-list></div></div><button type="button" class="btn pri np" data-new>${I('plus', 18)} Postare nouă</button>`;
    const box = $('[data-list]', el), draw = () => { const L = Forum.list(); $$('[data-tab]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === Forum.tab)); box.innerHTML = L.map(p => post(p)).join('') || `<div class="card empty">${I('chat', 28)}<h3>Nimic aici încă</h3><p>${Forum.q ? 'Încearcă alt cuvânt.' : Forum.tab === 'sav' ? 'Postările pe care le salvezi apar aici.' : 'Scrie prima ta postare.'}</p></div>`; bindPosts(box, draw); };
    $$('[data-tab]', el).forEach(b => b.onclick = () => { Forum.tab = b.dataset.tab; draw(); }); $('.srch input', el).oninput = e => { Forum.q = e.target.value; draw(); };
    $('[data-new]', el).onclick = async () => {
      const r = await dialog('Postare nouă', `<label class="fld">Ce vrei să întrebi sau să povestești?<textarea name="text" rows="5" maxlength="600" required></textarea></label><label class="fld">Subiect<select name="topic">${TOPICS.map(t => `<option>${t}</option>`).join('')}</select></label>`, 'Publică'), t = r && r.text.trim(); if (!t) return;
      S.fr.posts.unshift({ id: 'm' + Date.now().toString(36), at: Date.now(), mine: 1, nick: 'Tu', topic: TOPICS.includes(r.topic) ? r.topic : TOPICS[0], likes: 0, text: t, replies: [] }); await Forum.save(); Forum.tab = 'my'; Forum.q = ''; nav('forum', true); toast('Postarea este salvată în acest browser.'); danger(t);
    };
    draw();
  } },
  postare: { t: 'Postare', p: 'forum', r: el => {
    const p = Forum.by(Forum.open); if (!p) return location.replace('#forum'); const R = Forum.replies(p);
    el.innerHTML = head('Postare', nrep(R.length)) + `<div class="fo">${post(p, 1)}${R.map(r => `<div class="card rp"><div class="pob">${face(r.nick)}<div><b>${esc(r.nick)}</b></div></div><p class="nw">${esc(r.text)}</p></div>`).join('')}<form class="ask"><input aria-label="Scrie un răspuns" placeholder="Scrie un răspuns…" autocomplete="off" maxlength="400"><button class="btn pri ic" aria-label="Trimite">${I('send')}</button></form><p class="fine">Răspunsul rămâne doar în acest browser.</p></div>`;
    bindPosts(el); $('.ask', el).onsubmit = async e => { e.preventDefault(); const t = $('.ask input', el).value.trim(); if (!t) return; (S.fr.replies[p.id] ||= []).push({ nick: 'Tu', text: t }); await Forum.save(); nav('postare', true); danger(t); };
  } }
});
