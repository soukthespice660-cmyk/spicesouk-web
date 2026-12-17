// Número propio para cada contacto por WhatsApp: «Pedido nº SS-1217-K4T7» o «Consulta nº SS-1217-K4T7» al principio del mensaje.
// Se genera en el navegador en el momento de pulsar; no se guarda nada ni se envía a ningún sitio salvo en el propio mensaje.
const L = {
  es: { order: 'Pedido nº', ask: 'Consulta nº' },
  en: { order: 'Order no.', ask: 'Enquiry no.' },
  fr: { order: 'Commande n°', ask: 'Demande n°' },
  aeb: { order: 'طلب رقم', ask: 'استفسار رقم' }
};
const lang = (document.documentElement.lang || 'es').toLowerCase();
const t = L[lang] || L[lang.slice(0, 2)] || L.es;
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // sin 0/O ni 1/I para que se lea sin confusión

function code() {
  const d = new Date();
  const day = String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const r = new Uint8Array(4);
  (self.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => { r[i] = Math.floor(Math.random() * 256); });
  return `SS-${day}-${[...r].map(n => ALPHA[n % ALPHA.length]).join('')}`;
}
const HEADER = /^(Pedido nº|Consulta nº|Order no\.|Enquiry no\.|Commande n°|Demande n°|طلب رقم|استفسار رقم) SS-\d{4}-[A-Z0-9]{4}\n/;
const ORDER_WORDS = /pedir|pedido|reserv|order|commande|commander|طلب|ref\./i;

function stamp(urlStr, forceOrder) {
  let u;
  try { u = new URL(urlStr, location.href); } catch { return urlStr; }
  if (!/(^|\.)wa\.me$/.test(u.hostname)) return urlStr;
  const text = u.searchParams.get('text') || '';
  if (HEADER.test(text)) return urlStr;
  const isOrder = forceOrder || ORDER_WORDS.test(text);
  const full = `${isOrder ? t.order : t.ask} ${code()}\n${text}`.replace(/\n$/, '');
  return `${u.origin}${u.pathname}?text=${encodeURIComponent(full)}`;   // %20 en vez de «+», más seguro para WhatsApp
}

document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || e.defaultPrevented) return;                  // el selector rápido ya ha cancelado el clic del enlace genérico
  if (!/wa\.me/.test(a.getAttribute('href') || '')) return;
  const force = a.dataset.event === 'whatsapp_selector' || a.classList.contains('sw-send');
  a.href = stamp(a.href, force);
}, true);

const nativeOpen = window.open;
window.open = function (url, ...rest) {
  if (typeof url === 'string' && url.includes('wa.me')) url = stamp(url, true);   // carrito = pedido
  return nativeOpen.call(this, url, ...rest);
};
