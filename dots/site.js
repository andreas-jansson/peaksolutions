/* The real page with one of the ten in place of the dots: ?dots=1 to 10, or the arrow keys left and right. */
(() => {
  const nav = document.querySelector('.route'), plain = nav.innerHTML, links = [...nav.querySelectorAll('a')], L = DOTS.list, n = L.length; let k = Math.min(n, Math.max(1, +new URLSearchParams(location.search).get('dots') || 1)) - 1, set = null, row = [], at = 0;
  // site.js of the page keeps its own links; they stay where they are, out of sight, and say which stop is on
  const own = document.createElement('div'); own.hidden = true; nav.after(own); links.forEach((a) => own.append(a)); const box = document.createElement('div'); nav.before(box); nav.remove();
  const here = () => Math.max(0, links.findIndex((a) => a.hasAttribute('aria-current')));
  const mark = (jump) => { at = here(); row.forEach((a, i) => (i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); set(at, jump); };
  const show = (i) => { k = (i + n) % n; const v = document.createElement('nav'); v.className = 'route'; v.setAttribute('aria-label', 'On this page'); v.innerHTML = plain.replace(/ aria-current="true"/g, ''); box.replaceChildren(v); row = [...v.querySelectorAll('a')]; set = DOTS.dress(v, k); mark(true); name.textContent = `${k + 1}. ${L[k].name}`; const u = new URL(location.href); u.searchParams.set('dots', k + 1); try { history.replaceState(null, '', u); } catch (e) { /* from disk */ } };
  const pick = document.createElement('div'); pick.className = 'pick'; pick.dataset.ui = ''; pick.innerHTML = `<button type="button" aria-label="Previous design">←</button><b aria-live="polite"></b><button type="button" aria-label="Next design">→</button><a href="dots/${DOTS.page || 'index.html'}">See all</a>`; document.body.append(pick); const name = pick.querySelector('b'), [l, r] = pick.querySelectorAll('button'); l.onclick = () => show(k - 1); r.onclick = () => show(k + 1);
  addEventListener('keydown', (e) => { if (e.target.closest('input, textarea')) return; if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1); });
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a'); if (!a || !/^#/.test(a.getAttribute('href') || '')) return; e.preventDefault(); document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'instant' }); });   // the page lives one folder down, so its links are followed by hand
  new MutationObserver(() => { if (here() !== at) mark(false); }).observe(own, { subtree: true, attributes: true, attributeFilter: ['aria-current'] }); show(k);
})();
