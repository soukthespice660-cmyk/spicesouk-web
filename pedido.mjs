// Ventana de elección rápida: al pulsar «Pedir por WhatsApp» el cliente marca qué quiere y para cuándo, y el mensaje sale ya escrito.
const L = {
  es: { title: '¿Qué te apetece?', hint: 'Puedes elegir varios', when: '¿Para cuándo?', send: 'Enviar por WhatsApp', own: 'Prefiero escribir yo', close: 'Cerrar',
    dishes: ['Cuscús', 'Pasta', 'Ojja', 'Kafteji', 'Brik', 'Chorba frik', 'Libanesa', 'Dulces'], days: ['Hoy', 'Mañana', 'Fin de semana', 'Otro día'],
    dayText: ['para hoy', 'para mañana', 'para el fin de semana', 'para otro día'], and: ' y ' },
  en: { title: 'What are you in the mood for?', hint: 'Choose as many as you like', when: 'For when?', send: 'Send on WhatsApp', own: 'I’d rather write myself', close: 'Close',
    dishes: ['Couscous', 'Pasta', 'Ojja', 'Kafteji', 'Brik', 'Chorba frik', 'Libanaise', 'Sweets'], days: ['Today', 'Tomorrow', 'Weekend', 'Another day'],
    dayText: ['for today', 'for tomorrow', 'for the weekend', 'for another day'], and: ' and ' },
  fr: { title: 'Qu’est-ce qui vous ferait plaisir ?', hint: 'Plusieurs choix possibles', when: 'Pour quand ?', send: 'Envoyer sur WhatsApp', own: 'Je préfère écrire moi-même', close: 'Fermer',
    dishes: ['Couscous', 'Pâtes', 'Ojja', 'Kafteji', 'Brik', 'Chorba frik', 'Libanaise', 'Douceurs'], days: ['Aujourd’hui', 'Demain', 'Week-end', 'Un autre jour'],
    dayText: ['pour aujourd’hui', 'pour demain', 'pour le week-end', 'pour un autre jour'], and: ' et ' },
  aeb: { title: 'شنوة تحب؟', hint: 'تنجم تختار أكثر من واحد', when: 'لوقتاش؟', send: 'ابعث على واتساب', own: 'نفضّل نكتب وحدي', close: 'سكّر',
    dishes: ['كسكسي', 'مقرونة', 'عجة', 'كفتاجي', 'بريك', 'شربة فريك', 'ليبانيز', 'حلويات'], days: ['اليوم', 'غدوة', 'الويكاند', 'نهار آخر'],
    dayText: ['لليوم', 'لغدوة', 'للويكاند', 'لنهار آخر'], and: ' و ' }
};
const lang = (document.documentElement.lang || 'es').toLowerCase();
const t = L[lang] || L[lang.slice(0, 2)] || L.es;
const generic = document.querySelector('a.wa-float')?.href;
if (generic) {
  let base = '';
  try { base = decodeURIComponent(new URL(generic).searchParams.get('text') || ''); } catch {}
  const phone = new URL(generic).pathname.replace(/\D/g, '');
  let dlg = null, lastFocus = null;

  const open = () => {
    lastFocus = document.activeElement;
    const sel = new Set(); let day = -1;
    dlg = document.createElement('div');
    dlg.className = 'pq-overlay';
    dlg.innerHTML = `<div class="pq-card" role="dialog" aria-modal="true" aria-labelledby="pq-t">
      <button type="button" class="pq-x" aria-label="${t.close}">×</button>
      <h2 id="pq-t">${t.title}</h2><p class="pq-hint">${t.hint}</p>
      <div class="pq-chips" role="group" aria-labelledby="pq-t">${t.dishes.map((d, i) => `<button type="button" class="pq-chip" data-d="${i}" aria-pressed="false">${d}</button>`).join('')}</div>
      <h3>${t.when}</h3>
      <div class="pq-chips" role="radiogroup" aria-label="${t.when}">${t.days.map((d, i) => `<button type="button" class="pq-chip" role="radio" data-w="${i}" aria-checked="false">${d}</button>`).join('')}</div>
      <button type="button" class="pq-send">${t.send}</button>
      <button type="button" class="pq-own">${t.own}</button></div>`;
    document.body.appendChild(dlg);
    document.body.classList.add('pq-open');
    const go = (href, ev) => {
      const a = document.createElement('a');
      a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.dataset.event = ev; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove(); close();
    };
    dlg.addEventListener('click', e => {
      const c = e.target.closest('button'); if (!c) { if (e.target === dlg) close(); return; }
      if (c.dataset.d !== undefined) { const i = +c.dataset.d; sel.has(i) ? sel.delete(i) : sel.add(i); c.setAttribute('aria-pressed', sel.has(i)); c.classList.toggle('on', sel.has(i)); }
      else if (c.dataset.w !== undefined) { day = day === +c.dataset.w ? -1 : +c.dataset.w; dlg.querySelectorAll('[data-w]').forEach(b => { const on = +b.dataset.w === day; b.setAttribute('aria-checked', on); b.classList.toggle('on', on); }); }
      else if (c.classList.contains('pq-x')) close();
      else if (c.classList.contains('pq-own')) go(generic, 'whatsapp_directo');
      else if (c.classList.contains('pq-send')) {
        const names = [...sel].sort((a, b) => a - b).map(i => t.dishes[i].toLowerCase());
        let list = names.length > 1 ? names.slice(0, -1).join(', ') + t.and + names[names.length - 1] : names[0] || '';
        let msg = base.replace(/[.!?]+$/, '');
        if (list) msg += ': ' + list;
        if (day >= 0) msg += (list ? ', ' : ' ') + t.dayText[day];
        go(`https://wa.me/${phone}?text=${encodeURIComponent(msg + '.')}`, 'whatsapp_selector');
      }
    });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = [...dlg.querySelectorAll('button')]; const i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    dlg.querySelector('.pq-chip').focus();
  };
  const close = () => {
    if (!dlg) return;
    dlg.remove(); dlg = null; document.body.classList.remove('pq-open');
    try { lastFocus && lastFocus.focus(); } catch {}
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.href !== generic || a.dataset.event || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (document.querySelector('.entry-veil')) return;
    e.preventDefault();
    open();
  }, true);
}
