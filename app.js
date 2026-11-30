/* dnzFX site behaviour. Plain JS, no libraries. Every effect is optional: with JS off (or reduced motion on) the page still reads fine. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  /* ----- scroll progress bar + reveal on scroll ----- */
  const bar = document.querySelector('.progress');
  if (bar) {
    let tick = false;
    const upd = () => { const h = document.documentElement; bar.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`; tick = false; };
    addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .14, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => (reduce ? el.classList.add('in') : io.observe(el)));

  /* ----- cursor glow (background) + spotlight on cards + magnetic buttons ----- */
  if (finePointer && !reduce) {
    document.body.classList.add('has-pointer');
    const glow = document.querySelector('.cursor-glow');
    let gx = 0, gy = 0, raf = 0;
    addEventListener('pointermove', (e) => {
      gx = e.clientX; gy = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (glow) glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`; });
    }, { passive: true });
    $$('.card').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }));
    $$('.btn, .chip, .copy').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 10}px, ${((e.clientY - r.top) / r.height - .5) * 8}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ----- animated counters ----- */
  const count = (el) => {
    const to = +el.dataset.to, dur = reduce ? 1 : 1400, t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const cio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { count(e.target); cio.unobserve(e.target); } }), { threshold: .6 });
  $$('[data-to]').forEach((el) => cio.observe(el));

  /* ----- before / after slider: drag, touch, keyboard, one gentle auto-sweep when it first scrolls into view ----- */
  $$('.compare').forEach((box) => {
    let pos = 50, touched = false;
    const set = (p) => { pos = Math.max(0, Math.min(100, p)); box.style.setProperty('--pos', pos + '%'); box.setAttribute('aria-valuenow', Math.round(pos)); };
    const fromEvent = (e) => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    const touch = () => { touched = true; box.classList.add('touched'); };
    box.addEventListener('pointerdown', (e) => { touch(); box.classList.add('drag'); box.setPointerCapture(e.pointerId); fromEvent(e); });
    box.addEventListener('pointermove', (e) => { if (box.classList.contains('drag')) fromEvent(e); });
    const end = () => box.classList.remove('drag'); box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('keydown', (e) => {
      const k = { ArrowLeft: -4, ArrowRight: 4, Home: -100, End: 100 }[e.key]; if (k === undefined) return;
      e.preventDefault(); touch(); set(e.key === 'Home' ? 0 : e.key === 'End' ? 100 : pos + k);
    });
    set(50);
    const sweep = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return; sweep.unobserve(box);
      if (reduce) return;
      const t0 = performance.now(), D = 2600;
      const run = (t) => {
        if (touched) return; const p = Math.min(1, (t - t0) / D);
        set(50 + Math.sin(p * Math.PI * 2) * 34 * (1 - p * .4));
        if (p < 1) requestAnimationFrame(run); else set(50);
      };
      setTimeout(() => requestAnimationFrame(run), 500);
    }), { threshold: .55 });
    sweep.observe(box);
  });

  /* ----- copy buttons ----- */
  const toast = document.querySelector('.toast');
  const say = (msg) => { if (!toast) return; toast.textContent = msg; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2200); };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const text = document.querySelector(b.dataset.copy).textContent.trim();
    try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents(document.querySelector(b.dataset.copy)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); }
    const old = b.textContent; b.textContent = 'Copied'; b.classList.add('done'); say('Copied to clipboard');
    setTimeout(() => { b.textContent = old; b.classList.remove('done'); }, 1800);
  }));

  /* ----- showcase: filter chips + lightbox ----- */
  const gallery = document.querySelector('.gallery');
  if (gallery) {
    const shots = $$('.shot', gallery);
    $$('.chip').forEach((chip) => chip.addEventListener('click', () => {
      $$('.chip').forEach((c) => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
      const f = chip.dataset.filter; let n = 0;
      shots.forEach((s) => {
        const show = f === 'all' || s.dataset.tags.split(' ').includes(f);
        s.classList.toggle('hide', !show);
        if (show) { s.classList.remove('pop'); void s.offsetWidth; if (!reduce) { s.style.animationDelay = (n++ * 55) + 'ms'; s.classList.add('pop'); } }
      });
    }));
    const lb = document.querySelector('.lightbox'), img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let idx = 0, opener = null;
    const visible = () => shots.filter((s) => !s.classList.contains('hide'));
    const show = (i) => {
      const v = visible(); idx = (i + v.length) % v.length; const s = v[idx];
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      img.src = s.dataset.full; img.alt = s.dataset.alt; cap.innerHTML = `<b>${s.dataset.title}</b> · ${idx + 1} / ${v.length}`;
    };
    const open = (s) => { opener = s; lb.classList.add('open'); document.body.style.overflow = 'hidden'; show(visible().indexOf(s)); lb.querySelector('.lb-close').focus(); };
    const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; if (opener) opener.focus(); };
    shots.forEach((s) => s.addEventListener('click', () => open(s)));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    addEventListener('keydown', (e) => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1); });
    let sx = null;
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }
})();
