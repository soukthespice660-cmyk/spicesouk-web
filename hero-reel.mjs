// Portada tipo reel: carrusel de mundos de color. Cambia solo cada 3,3 s, se para al pasar el ratón, al enfocar con
// teclado, con la pestaña oculta o con el botón de pausa; deslizar en móvil; sin movimiento automático si el sistema
// pide «reducir movimiento». Las imágenes de cada diapositiva se cargan justo antes de verse.
const root = document.querySelector('.rh');
if (root) {
  const slides = [...root.querySelectorAll('.rh-slide')], dots = [...root.querySelectorAll('.rh-dots button')];
  const num = root.querySelector('[data-rh-num]'), pauseBtn = root.querySelector('[data-rh-pause]');
  const rtl = document.documentElement.dir === 'rtl', n = slides.length, DELAY = 3300;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let cur = 0, timer = 0, userPaused = reduce.matches, hover = false, focus = false;

  const hydrate = i => slides[i % n].querySelectorAll('img[data-src]').forEach(im => {
    if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
  });
  function go(i, dir) {
    i = (i + n) % n; if (i === cur) return;
    hydrate(i); hydrate(i + 1);
    const back = dir ? dir < 0 : i < cur;
    root.classList.toggle('rh-back', back);
    slides.forEach((s, k) => {
      const on = k === i; s.classList.toggle('is-active', on); s.classList.toggle('is-leaving', k === cur);
      if (on) { s.removeAttribute('aria-hidden'); s.inert = false; } else { s.setAttribute('aria-hidden', 'true'); s.inert = true; }
    });
    dots.forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    num.textContent = String(i + 1).padStart(2, '0');
    cur = i; schedule();
  }
  function schedule() {
    clearTimeout(timer);
    root.classList.toggle('rh-paused', userPaused);
    const hold = userPaused || hover || focus || document.hidden;
    root.classList.toggle('rh-hold', hold); root.style.setProperty('--rh-delay', DELAY + 'ms');
    if (hold) return;
    timer = setTimeout(() => go(cur + 1, 1), DELAY);
  }
  function setPaused(p) {
    userPaused = p; pauseBtn.setAttribute('aria-pressed', String(p));
    pauseBtn.setAttribute('aria-label', p ? root.dataset.labelPlay : root.dataset.labelPause); schedule();
  }
  root.querySelector('[data-rh-prev]').addEventListener('click', () => go(cur + (rtl ? 1 : -1), rtl ? 1 : -1));
  root.querySelector('[data-rh-next]').addEventListener('click', () => go(cur + (rtl ? -1 : 1), rtl ? -1 : 1));
  pauseBtn.addEventListener('click', () => setPaused(!userPaused));
  dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
  root.addEventListener('keydown', e => {
    if (e.target.closest('a,input')) return;
    if (e.key === 'ArrowRight') go(cur + (rtl ? -1 : 1)); else if (e.key === 'ArrowLeft') go(cur + (rtl ? 1 : -1));
  });
  // ratón y teclado paran el paso automático (WCAG 2.2.2)
  if (matchMedia('(hover: hover)').matches) {
    root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hover = true; schedule(); } });
    root.addEventListener('pointerleave', () => { hover = false; schedule(); });
  }
  root.addEventListener('focusin', () => { focus = true; schedule(); });
  root.addEventListener('focusout', e => { if (!root.contains(e.relatedTarget)) { focus = false; schedule(); } });
  document.addEventListener('visibilitychange', schedule);
  reduce.addEventListener?.('change', () => setPaused(reduce.matches));
  // deslizar con el dedo (o arrastrar)
  const track = root.querySelector('.rh-track'); let x0 = null, y0 = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
  track.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { const fwd = (dx < 0) !== rtl; go(cur + (fwd ? 1 : -1), fwd ? 1 : -1); }
  });
  track.addEventListener('pointercancel', () => { x0 = null; });
  // al cargar, prepara la siguiente diapositiva sin frenar la primera
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  addEventListener('load', () => idle(() => hydrate(1)), { once: true });
  // la palabra gigante nunca se sale de la pantalla (árabe, francés largo…)
  const words = slides.map(s => s.querySelector('.rh-word'));
  function fit() {
    const max = root.clientWidth * 0.94;
    words.forEach(w => { w.style.fontSize = ''; const ww = w.scrollWidth; if (ww > max) w.style.fontSize = (parseFloat(getComputedStyle(w).fontSize) * max / ww) + 'px'; });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  let rz = 0; addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(fit); });
  // para revisar: ?slide=3 abre en esa diapositiva y la deja quieta
  const want = parseInt(new URLSearchParams(location.search).get('slide'), 10);
  if (want >= 1 && want <= n) { userPaused = true; go(want - 1); }
  setPaused(userPaused);
}

// Enlaces a secciones de esta misma página (#menu, #how, #offers): desplazamiento suave sin recargar,
// también cuando la URL trae parámetros (?fbclid, ?utm_…) que con <base href="/"> harían recargar la página.
document.addEventListener('click', e => {
  const a = e.target.closest('a[href*="#"]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin || u.pathname !== location.pathname || !u.hash || u.hash === '#') return;
  const t = document.getElementById(decodeURIComponent(u.hash.slice(1)));
  if (!t) return;
  e.preventDefault();
  t.scrollIntoView({ block: 'start' }); // usa scroll-behavior:smooth del CSS (y respeta «reducir movimiento»)
  history.pushState(null, '', location.pathname + location.search + u.hash);
  if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
});

// Carta: los platos con foto de plato entero flotan sobre la tarjeta (recortes de assets/reel). El resto conserva su foto.
{
  const FLOTA = {
    'chorba-frik': ['chorba', 380, 640], tajin: ['tajin', 380, 640], salad: ['ensalada', 380, 640], mechouiya: ['mechouiya', 380, 640],
    loubia: ['loubia', 340, 448], ojja: ['ojja', 380, 640], kamouniya: ['kamouniya', 512]
  };
  const grid = document.getElementById('food-grid');
  let k = 0;
  const flota = () => grid.querySelectorAll('.card-photo img:not([data-flota])').forEach(im => {
    const m = /product-woven-([a-z-]+)-card\.webp/.exec(im.getAttribute('src') || ''); const f = m && FLOTA[m[1]];
    im.dataset.flota = f ? '1' : '0'; if (!f) return;
    const [n, ...w] = f;
    im.src = `assets/reel/${n}-${w[w.length - 1]}.webp`;
    im.srcset = w.map(x => `assets/reel/${n}-${x}.webp ${x}w`).join(', '); im.sizes = '(max-width:640px) 42vw, 320px';
    const p = im.closest('.card-photo'); p.classList.add('flota'); p.style.setProperty('--fd', (-(k++ % 5) * 1.1) + 's');
    p.closest('.food-card')?.classList.add('flota-card');
  });
  if (grid) { flota(); new MutationObserver(flota).observe(grid, { childList: true, subtree: true }); }
}
