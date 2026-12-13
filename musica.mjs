// Música de ambiente: intenta arrancar sola; si el navegador lo impide, arranca con el primer toque, clic o tecla.
const L = {
  es: { on: 'Activar música', off: 'Pausar música', vol: 'Volumen de la música', mute: 'Silenciar', unmute: 'Activar sonido', group: 'Música de ambiente' },
  en: { on: 'Play music', off: 'Pause music', vol: 'Music volume', mute: 'Mute', unmute: 'Unmute', group: 'Ambient music' },
  fr: { on: 'Lancer la musique', off: 'Mettre la musique en pause', vol: 'Volume de la musique', mute: 'Couper le son', unmute: 'Réactiver le son', group: 'Musique d’ambiance' },
  aeb: { on: 'شغّل الموسيقى', off: 'أوقف الموسيقى', vol: 'مستوى الصوت', mute: 'اكتم الصوت', unmute: 'شغّل الصوت', group: 'موسيقى الأجواء' }
};
const lang = (document.documentElement.lang || 'es').toLowerCase();
const t = L[lang] || L[lang.slice(0, 2)] || L.es;
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  sget: k => { try { return sessionStorage.getItem(k); } catch { return null; } },
  sset: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} }
};
const audio = new Audio('ambiente-v8.mp3');
audio.loop = true;
audio.preload = 'auto';
audio.volume = Math.min(1, Math.max(0, parseFloat(store.get('sw-music-vol') ?? '0.25')));
audio.muted = store.get('sw-music-muted') === '1';
const resume = parseFloat(store.sget('sw-music-t') || '0');
if (resume > 0) audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = resume % (audio.duration || 120); } catch {} }, { once: true });

const wrap = document.createElement('aside');
wrap.className = 'music-ctl';
wrap.setAttribute('aria-label', t.group);
wrap.dir = 'ltr';
wrap.innerHTML = `<button type="button" class="mc-play" aria-label="${t.on}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5.5v13l11-6.5z"/><path class="i-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg></button>
<input type="range" class="mc-vol" min="0" max="100" step="1" aria-label="${t.vol}">
<button type="button" class="mc-mute" aria-label="${t.mute}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path class="i-wave" d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path class="i-x" d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
document.body.appendChild(wrap);
const bPlay = wrap.querySelector('.mc-play'), bMute = wrap.querySelector('.mc-mute'), vol = wrap.querySelector('.mc-vol');
vol.value = Math.round(audio.volume * 100);

function paint() {
  const playing = !audio.paused;
  wrap.classList.toggle('is-playing', playing);
  wrap.classList.toggle('is-muted', audio.muted || audio.volume === 0);
  bPlay.setAttribute('aria-label', playing ? t.off : t.on);
  bMute.setAttribute('aria-label', audio.muted ? t.unmute : t.mute);
  vol.style.setProperty('--v', vol.value + '%');
}
let armed = false;
function disarm() { armed = false; ['pointerdown', 'keydown', 'touchend'].forEach(e => removeEventListener(e, kick, true)); }
function kick(ev) {
  if (!armed || wrap.contains(ev.target)) return;
  start();
}
function arm() {
  if (armed) return;
  armed = true;
  ['pointerdown', 'keydown', 'touchend'].forEach(e => addEventListener(e, kick, { capture: true, passive: true }));
}
let ramp = null;
function fadeIn() {
  const goal = vol.value / 100;
  if (ramp || goal === 0) return;
  audio.volume = 0;
  const t0 = performance.now();
  ramp = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / 3000);
    audio.volume = goal * k;
    if (k >= 1) { clearInterval(ramp); ramp = null; paint(); }
  }, 80);
}
function start() {
  return audio.play().then(() => { disarm(); fadeIn(); store.set('sw-music-pref', 'on'); paint(); }).catch(() => { arm(); paint(); });
}
bPlay.addEventListener('click', () => {
  if (audio.paused) { store.set('sw-music-pref', 'on'); start(); }
  else { audio.pause(); store.set('sw-music-pref', 'off'); disarm(); paint(); }
});
bMute.addEventListener('click', () => { audio.muted = !audio.muted; store.set('sw-music-muted', audio.muted ? '1' : '0'); paint(); });
vol.addEventListener('input', () => { if (ramp) { clearInterval(ramp); ramp = null; } audio.volume = vol.value / 100; if (audio.muted && audio.volume > 0) { audio.muted = false; store.set('sw-music-muted', '0'); } store.set('sw-music-vol', String(audio.volume)); paint(); });
audio.addEventListener('play', paint); audio.addEventListener('pause', paint);
addEventListener('pagehide', () => store.sset('sw-music-t', String(audio.currentTime || 0)));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!audio.paused) { audio.pause(); audio._auto = true; } }
  else if (audio._auto) { audio._auto = false; start(); }
});
paint();
// Pantalla de entrada: el clic o toque da permiso al navegador para que la música suene desde el principio.
const V = {
  es: { phrase: 'Raíces tunecinas.<br><em>Alma madrileña.</em>', enter: 'Entrar', label: 'Bienvenida' },
  en: { phrase: 'Tunisian roots.<br><em>Madrid soul.</em>', enter: 'Enter', label: 'Welcome' },
  fr: { phrase: 'Racines tunisiennes.<br><em>Âme madrilène.</em>', enter: 'Entrer', label: 'Bienvenue' },
  aeb: { phrase: 'أصول تونسية<br><em>وروح مدريد</em>', enter: 'ادخل', label: 'مرحبا' }
};
const vt = V[lang] || V[lang.slice(0, 2)] || V.es;
function openVeil() {
  const v = document.createElement('div');
  v.className = 'entry-veil';
  v.setAttribute('role', 'dialog');
  v.setAttribute('aria-modal', 'true');
  v.setAttribute('aria-label', vt.label);
  v.innerHTML = `<div class="ev-card"><img src="assets/header-emblem.webp" alt="The Spice Souk" width="192" height="149" decoding="async"><p class="ev-phrase">${vt.phrase}</p><button type="button" class="ev-go">${vt.enter}</button></div>`;
  document.body.appendChild(v);
  document.body.classList.add('ev-open');
  const go = v.querySelector('.ev-go');
  function close() {
    store.sset('sw-entered', '1');
    store.set('sw-music-pref', 'on');
    start();
    v.classList.add('is-out');
    document.body.classList.remove('ev-open');
    setTimeout(() => v.remove(), 700);
    removeEventListener('keydown', onKey, true);
  }
  function onKey(e) {
    if (e.key === 'Tab') { e.preventDefault(); go.focus(); }
  }
  go.addEventListener('click', close);
  addEventListener('keydown', onKey, true);
  go.focus();
}
const prefNow = store.get('sw-music-pref');
if (prefNow === 'off') { /* el visitante eligió silencio: se respeta */ }
else if (store.sget('sw-entered') === '1') start();
else openVeil();
