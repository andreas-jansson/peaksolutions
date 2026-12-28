/* Which look is on: buttons, keys and the address (?at=drone&b=4). The looks themselves are in looks.js. */
{
  const Q = new URLSearchParams(location.search), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], num = (k) => Math.min(10, Math.max(0, Q.get(k) | 0));
  const st = window.LOOK_STATE = { a: Q.has('a') ? num('a') : 1, b: Q.has('b') ? num('b') : 1, kind: Q.has('b') && !Q.has('a') ? 'b' : 'a', api: null }, list = { a: LOOKS.whole, b: LOOKS.apart };
  if (!Q.has('at')) { Q.set('at', 'jet'); history.replaceState(null, '', `?${Q}`); }
  const secs = $$('main > .device'), devs = $('.devs'); devs.innerHTML = secs.map((s) => `<button type="button" data-at="${s.id}">${s.dataset.name}</button>`).join('');
  for (const k of ['a', 'b']) {
    $(`.row[data-kind="${k}"] .chips`).innerHTML = list[k].map(([n], i) => `<button type="button" data-i="${i}" aria-pressed="false">${i ? `<i>${i}</i>` : ''}${n}</button>`).join('');
    $(`.grid[data-kind="${k}"]`).innerHTML = list[k].map(([n, t], i) => (i ? `<button type="button" data-i="${i}"><img src="pictures/${k}${i}.jpg" alt="" loading="lazy"><b>${i}. ${n}</b><span>${t}</span></button>` : '')).join('');
  }
  const show = () => { const [n, t] = list[st.kind][st[st.kind]], i = st[st.kind]; $('.say b').textContent = i ? `${i}. ${n}` : n; $('.say span').textContent = t;
    $$('.row').forEach((r) => { r.classList.toggle('live', r.dataset.kind === st.kind); $$('button', r).forEach((b) => { const on = +b.dataset.i === st[r.dataset.kind]; b.setAttribute('aria-pressed', on); if (on && r.dataset.kind === st.kind) { const c = b.parentElement; c.scrollTo({ left: b.offsetLeft - c.offsetLeft - c.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } }); });
    Q.delete('a'); Q.delete('b'); Q.set(st.kind, i); history.replaceState(null, '', `?${Q}`); };
  const pick = (kind, i) => { st.kind = kind; if (st.set) st.set(kind, i); else st[kind] = i; show(); };
  const sheet = $('.sheet'), open = (v) => { sheet.hidden = !v; if (v) $('.shut').focus(); else $('.all').focus({ preventScroll: true }); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { pick(b.closest('[data-kind]').dataset.kind, +b.dataset.i); if (!sheet.hidden) open(false); return; } const d = e.target.closest('[data-at]'); if (d && st.api) st.api.go(st.api.secs.findIndex((s) => s.id === d.dataset.at)); if (e.target.closest('.all')) open(true); if (e.target.closest('.shut')) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) return open(false); if (!sheet.hidden) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); const k = st.kind, at = st[k] + d; if (at > 10) pick(k === 'a' ? 'b' : 'a', 1); else if (at < 1) pick(k === 'a' ? 'b' : 'a', 10); else pick(k, at); });
  for (const k of ['wheel', 'touchmove']) sheet.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
  let at = null; st.frame = (a) => { if (a.cur < 1) { if (!a.flying) a.go(1); return; } const s = a.secs[a.cur]; if (at !== s.id) { at = s.id; $$('button', devs).forEach((b) => (b.dataset.at === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); Q.set('at', at); history.replaceState(null, '', `?${Q}`); } const want = st.kind === 'b'; if (a.there && s.classList.contains('open') !== want) a.setWide(want); };
  show();
}
