/* dnzFX site v4 motion upgrade. Plain JS; every effect is optional and skipped under reduced motion. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* word-by-word headings */
  const wio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); wio.unobserve(e.target); } }), { threshold: .4 });
  $$('section h2').forEach((h) => {
    if (reduce || h.children.length) return;
    let k = 0; h.innerHTML = h.textContent.split(' ').map((w) => `<span class="wd" style="--k:${k++}">${w}</span>`).join(' ');
    h.classList.add('words'); wio.observe(h);
  });

  if (!reduce) {
    let t = false;
    addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(() => { document.documentElement.style.setProperty('--scroll', scrollY); t = false; }); } }, { passive: true });
  }

  if (fine && !reduce) {
    $$('.card').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--rx', (((e.clientX - r.left) / r.width - .5) * 7).toFixed(2) + 'deg'); c.style.setProperty('--ry', (-((e.clientY - r.top) / r.height - .5) * 7).toFixed(2) + 'deg'); });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
    const st = document.querySelector('.stage');
    if (st) {
      st.addEventListener('pointermove', (e) => { const r = st.getBoundingClientRect(); st.style.setProperty('--sy2', (((e.clientX - r.left) / r.width - .5) * 9).toFixed(2) + 'deg'); st.style.setProperty('--sx', (4 - ((e.clientY - r.top) / r.height - .5) * 8).toFixed(2) + 'deg'); });
      st.addEventListener('pointerleave', () => { st.style.setProperty('--sy2', '0deg'); st.style.setProperty('--sx', '6deg'); });
    }
    const links = document.querySelector('.links');
    if (links) {
      const pill = document.createElement('span'); pill.className = 'pill'; links.prepend(pill);
      $$('a', links).forEach((a) => a.addEventListener('pointerenter', () => { pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; }));
    }
  }
})();
