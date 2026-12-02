/* dnzFX motion mode. Default follows the visitor's OS setting. The footer button lets a visitor choose full or reduced motion; the choice is remembered. */
(() => {
  const Q = '(prefers-reduced-motion: reduce)', norm = (s) => s.replace(/\s/g, '');
  const os = matchMedia(Q).matches; let pref = null;
  try { pref = localStorage.getItem('dnzmotion'); } catch {}
  const calm = pref === 'off' ? true : pref === 'on' ? false : os;
  document.documentElement.dataset.motion = calm ? 'calm' : 'full';
  if (calm !== os) {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => norm(q) === norm(Q) ? { matches: calm, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q);
    /* flip every reduced-motion block in the stylesheets so the CSS agrees with the choice */
    for (const sh of document.styleSheets) {
      let rules; try { rules = sh.cssRules; } catch { continue; }
      for (const r of rules) if (r.type === CSSRule.MEDIA_RULE && /prefers-reduced-motion/.test(r.media.mediaText)) r.media.mediaText = calm ? 'all' : 'not all';
    }
  }
  const wrap = document.querySelector('footer .wrap');
  if (wrap) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'mtoggle'; b.setAttribute('aria-pressed', String(!calm));
    b.textContent = calm ? 'Animations: reduced' : 'Animations: on';
    b.title = calm ? 'Turn animations on' : 'Reduce animations';
    b.addEventListener('click', () => { try { localStorage.setItem('dnzmotion', calm ? 'on' : 'off'); } catch {} location.reload(); });
    wrap.appendChild(b);
  }
})();
