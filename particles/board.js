/* Which style is on: buttons, keys and the address (?at=drone&style=4). The styles themselves are in styles.js. */
{
  const Q = new URLSearchParams(location.search), $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], last = STYLES.length - 1;
  const st = window.STYLE_STATE = { i: Q.has('style') ? Math.min(last, Math.max(0, Q.get('style') | 0)) : 1, apart: Q.has('open'), api: null };
  if (!Q.has('at')) { Q.set('at', 'jet'); history.replaceState(null, '', `?${Q}`); }
  const secs = $$('main > .device'), devs = $('.devs'), chips = $('.chips'), sheet = $('.sheet'), mode = $('.mode'); devs.innerHTML = secs.map((s) => `<button type="button" data-at="${s.id}">${s.dataset.name}</button>`).join('');
  chips.innerHTML = STYLES.map(({ name }, i) => `<button type="button" data-i="${i}" aria-pressed="false">${i ? `<i>${i}</i>` : ''}${name}</button>`).join('');
  $('.grid').innerHTML = STYLES.map(({ name, text }, i) => `<button type="button" data-i="${i}"><img src="pictures/${i}.jpg" alt="" loading="lazy"><b>${i ? `${i}. ` : ''}${name}</b><span>${text}</span></button>`).join('');
  const show = () => { const { name, text } = STYLES[st.i]; $('.say b').textContent = st.i ? `${st.i}. ${name}` : name; $('.say span').textContent = text; $$('button', chips).forEach((b) => { const on = +b.dataset.i === st.i; b.setAttribute('aria-pressed', on); if (on) chips.scrollTo({ left: b.offsetLeft - chips.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); });
    mode.textContent = st.apart ? 'Put it together' : 'Take it apart'; mode.setAttribute('aria-pressed', st.apart); Q.set('style', st.i); if (st.apart) Q.set('open', ''); else Q.delete('open'); history.replaceState(null, '', `?${Q}`); };
  const pick = (i) => { st.i = (i + last + 1) % (last + 1); st.apart = false; st.set?.(st.i); show(); }, open = (v) => { sheet.hidden = !v; $(v ? '.shut' : '.all').focus({ preventScroll: true }); };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { pick(+b.dataset.i); if (!sheet.hidden) open(false); return; } const d = e.target.closest('[data-at]'); if (d && st.api) st.api.go(st.api.secs.findIndex((s) => s.id === d.dataset.at)); if (e.target.closest('.mode')) { st.apart = !st.apart; show(); } if (e.target.closest('.all')) open(true); if (e.target.closest('.shut')) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) return open(false); const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!sheet.hidden || !d || e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); pick(st.i + d); });
  for (const k of ['wheel', 'touchmove']) sheet.addEventListener(k, (e) => e.stopPropagation(), { passive: true });
  let at = null; st.frame = (a) => { if (a.cur < 1) { if (!a.flying) a.go(1); return; } const s = a.secs[a.cur]; if (at !== s.id) { at = s.id; $$('button', devs).forEach((b) => (b.dataset.at === at ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); Q.set('at', at); history.replaceState(null, '', `?${Q}`); } if (a.there && s.classList.contains('open') !== st.apart) a.setWide(st.apart); };
  show();
}
