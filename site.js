/* dnzFX site v6 behaviour. Plain JS, no libraries. Loads after mode.js (which may override the reduced-motion query). */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* ----- liquid glass: displacement filters. Only Chromium draws url() inside backdrop-filter, so only it gets .lgx ----- */
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".012 .02" numOctaves="2" seed="7" result="n"/><feGaussianBlur in="n" stdDeviation="1.6" result="nb"/><feDisplacementMap in="SourceGraphic" in2="nb" scale="30" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="lg-refract-soft" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>`);
  if (navigator.userAgentData?.brands?.some((b) => /Chromium/.test(b.brand))) root.classList.add('lgx');

  /* ----- nav: plain text at the very top (flat paper), glass once content scrolls under it ----- */
  const top = () => root.classList.toggle('at-top', scrollY < 8);
  addEventListener('scroll', top, { passive: true }); top();

  /* ----- scene tone: whichever [data-tone] section crosses the middle of the screen colours the page ----- */
  const tones = $$('[data-tone]');
  if (tones.length) {
    const tio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) root.dataset.tone = e.target.dataset.tone; }), { rootMargin: '-50% 0px -50% 0px' });
    tones.forEach((t) => tio.observe(t));
  }

  /* ----- scroll-scrub fallback for browsers without animation-timeline: write progress (0..1) to --p ----- */
  if (root.classList.contains('nosdt')) {
    const scenes = $$('[data-scene]'), solo = $$('.sc').filter((el) => !el.closest('[data-scene]'));
    // same range maths as CSS view timelines (block axis)
    const prog = (el, rn) => {
      const r = el.getBoundingClientRect(), vh = innerHeight, m = Math.min(r.height, vh);
      if (rn === 'contain') return r.height > vh ? -r.top / (r.height - vh) : (vh - r.bottom) / (vh - r.height || 1);
      if (rn === 'entry') return (vh - r.top) / (m || 1);
      if (rn === 'exit') return (m - r.bottom) / (m || 1);
      return (vh - r.top) / (vh + r.height); // cover
    };
    const items = [...scenes.map((el) => [el, el.dataset.scene === 'exit' ? 'exit' : 'contain']),
      ...solo.map((el) => [el, getComputedStyle(el).getPropertyValue('--rn').trim() || 'cover'])];
    let queued = false;
    const run = () => {
      queued = false;
      const vals = items.map(([el, rn]) => Math.max(0, Math.min(1, prog(el, rn))));  // read all, then write
      items.forEach(([el], i) => el.style.setProperty('--p', vals[i].toFixed(4)));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask, { passive: true }); run();
  }

  /* ----- pre-rendered loops: play only while on screen; calm mode keeps the poster ----- */
  const vids = $$('video[data-loop]');
  if (!reduce && vids.length) {
    const vio = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '120px 0px' });
    vids.forEach((v) => vio.observe(v));
  }

  /* ----- before / after slider: drag, touch, keyboard, one gentle auto-sweep the first time it is seen ----- */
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
    if (reduce) return;
    const sweep = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return; sweep.unobserve(box);
      const t0 = performance.now() + 500, D = 2600;
      const step = (t) => {
        if (touched) return; const p = Math.max(0, Math.min(1, (t - t0) / D));
        set(50 + Math.sin(p * Math.PI * 2) * 34 * (1 - p * .4));
        if (p < 1) requestAnimationFrame(step); else set(50);
      };
      requestAnimationFrame(step);
    }), { threshold: .6 });
    sweep.observe(box);
  });

  /* ----- scene picker: swap both halves together, only once both have loaded ----- */
  $$('.picks').forEach((bar) => {
    const box = bar.parentElement.querySelector('.compare'), [before, after] = $$('img', box), btns = $$('button', bar);
    let want = '';
    btns.forEach((b) => b.addEventListener('click', () => {
      if (b.getAttribute('aria-pressed') === 'true') return;
      const k = want = b.dataset.shot;
      btns.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      box.classList.add('swap');
      const urls = ['default', 'v11'].map((v) => 'assets/cmp-' + k + '-' + v + '.jpg');
      Promise.all(urls.map((u) => { const i = new Image(); i.src = u; return i.decode(); }))
        .then(() => { if (want !== k) return; before.src = urls[0]; after.src = urls[1]; box.classList.remove('swap'); })
        .catch(() => { if (want === k) box.classList.remove('swap'); });
    }));
  });

  /* ----- copy buttons + toast ----- */
  const toast = document.querySelector('.toast');
  const say = (msg) => { if (!toast) return; toast.textContent = msg; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('show'), 2200); };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const src = document.querySelector(b.dataset.copy), text = src.textContent.trim();
    try { await navigator.clipboard.writeText(text); } catch { const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges(); }
    const old = b.textContent; b.textContent = 'Copied'; b.classList.add('done'); say('Copied to clipboard');
    setTimeout(() => { b.textContent = old; b.classList.remove('done'); }, 1800);
  }));

  /* ----- showcase: filter chips + lightbox ----- */
  const gallery = document.querySelector('.gallery') || document.querySelector('.tilts');
  if (gallery) {
    const shots = $$('.shot, figure[data-full]', gallery);
    $$('.chip').forEach((chip) => chip.addEventListener('click', () => {
      $$('.chip').forEach((c) => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
      const f = chip.dataset.filter; let n = 0;
      shots.forEach((s) => {
        const show = f === 'all' || s.dataset.tags.split(' ').includes(f);
        s.classList.toggle('hide', !show);
        if (show && !reduce) { s.classList.remove('pop'); void s.offsetWidth; s.style.animationDelay = (n++ * 55) + 'ms'; s.classList.add('pop'); }
      });
    }));
    const lb = document.querySelector('.lightbox'), img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let idx = 0, opener = null;
    const visible = () => shots.filter((s) => !s.classList.contains('hide'));
    const show = (i) => {
      const v = visible(); idx = (i + v.length) % v.length; const s = v[idx];
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
      img.src = s.dataset.full; img.alt = s.dataset.alt;
      cap.replaceChildren(Object.assign(document.createElement('b'), { textContent: s.dataset.title }), ` · ${idx + 1} / ${v.length}`);
    };
    const open = (s) => { opener = s; lb.classList.add('open'); document.body.style.overflow = 'hidden'; show(visible().indexOf(s)); lb.querySelector('.lb-close').focus(); };
    const close = () => { lb.classList.remove('open'); document.body.style.overflow = ''; if (opener) opener.focus(); };
    shots.forEach((s) => { s.addEventListener('click', () => open(s)); if (s.tagName !== 'BUTTON') s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(s); } }); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') show(idx + 1); if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'Tab') { // keep focus inside the dialog
        const f = $$('.lb-btn', lb), i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    let sx = null;
    lb.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', (e) => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }
})();

/* Privacy-friendly visit counter: no cookies, no third party. Sends the page path, referrer and screen width to our own server
   (see privacy.html). Skipped on localhost. */
(() => {
  if (!/^(www\.)?dnzfx\.com$/.test(location.hostname)) return;
  const send = (k) => { try { navigator.sendBeacon('https://key.dnzfx.com/t', JSON.stringify({ p: location.pathname, r: document.referrer, w: innerWidth, k })); } catch (e) {} };
  send('v');
  let beats = 0;
  const t = setInterval(() => { if (document.visibilityState === 'visible' && ++beats <= 30) send('h'); else if (beats > 30) clearInterval(t); }, 60000);
})();

(() => {
  const film = document.querySelector('#drive'), toggle = document.querySelector('#motion');
  if (film) {
    const play = () => film.play().catch(() => { toggle.textContent = 'Play video'; });
    film.addEventListener('play', () => toggle.textContent = 'Pause video');
    film.addEventListener('pause', () => toggle.textContent = 'Play video');
    toggle.onclick = () => film.paused ? play() : film.pause();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }
  const campaign = new URLSearchParams(location.search).get('campaign');
  let tag = 'direct';
  try {
    if (campaign && /^[a-zA-Z0-9_-]{1,40}$/.test(campaign)) sessionStorage.setItem('source',campaign);
    tag = sessionStorage.getItem('source') || tag;
  } catch {}
  const record = (action) => {
    if (/^(www\.)?dnzfx\.com$/.test(location.hostname)) navigator.sendBeacon('https://key.dnzfx.com/interest',tag+'|'+action);
  };
  if (!campaign && location.pathname.match(/\/(index\.html)?$/)) record('visit');
  const moods = document.querySelectorAll('[data-look]');
  moods.forEach(btn => btn.onclick = () => {
    document.getElementById('grade').style.filter = btn.dataset.look;
    moods.forEach(b => b.setAttribute('aria-pressed',String(b===btn)));
    record('ai');
  });
  document.querySelector('.compare')?.addEventListener('pointerdown',()=>record('compare'),{once:true});
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(a && location.pathname.endsWith('buy.html') && a.closest('.offer') && a.hostname.endsWith('patreon.com')) record('checkout');
  });
})();

// key.dnzfx.com is another origin, where page transitions cannot run: fade out, then go.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href^="https://key.dnzfx.com/"]');
  if (!a || !/^\/(presets|key)$/.test(a.pathname)) return;            // never downloads
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault();
  document.body.style.transition = 'opacity .22s ease';
  document.body.style.opacity = '0';
  setTimeout(function () { location.assign(a.href); }, 220);
});
window.addEventListener('pageshow', function () { document.body.style.opacity = ''; });
