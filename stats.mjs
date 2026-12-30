// Medición agregada sin cookies: envía solo evento, página, idioma y host del referrer. Sin IDs ni IP guardada.
import { language } from './locale.mjs';

// Visitas internas: abre la web con ?yo=1 para que este navegador no cuente (contador ni GA4); ?yo=0 lo vuelve a activar.
const internalKey='spice-souk-interno';
function readInternal(){
  let on=false;
  try{
    const url=new URL(location.href);const yo=url.searchParams.get('yo');
    if(yo==='1')localStorage.setItem(internalKey,'1');
    if(yo==='0')localStorage.removeItem(internalKey);
    on=localStorage.getItem(internalKey)==='1';
    if(yo==='1'||yo==='0'){
      url.searchParams.delete('yo');history.replaceState(null,'',url.pathname+url.search+url.hash);
      const note=document.createElement('div');note.setAttribute('role','status');
      note.textContent=yo==='1'?'Este navegador ya no cuenta en las estadísticas.':'Este navegador vuelve a contar en las estadísticas.';
      note.style.cssText='position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:9999;background:#14232B;color:#F6F0E4;padding:12px 18px;border-radius:10px;font:500 15px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35);max-width:calc(100% - 32px);text-align:center';
      const show=()=>{document.body.append(note);setTimeout(()=>note.remove(),5000);};
      document.body?show():addEventListener('DOMContentLoaded',show);
    }
  }catch{/* Sin almacenamiento: se cuenta como siempre. */}
  return on;
}
export const isInternal=readInternal();

const endpoint='https://spicesouk-stats.soukthespice660.workers.dev/';
function send(event){
  if(isInternal)return;
  try{if(event!=='pageview'&&window['ga-disable-G-DWWVDJSC6E']===false&&typeof window.gtag==='function')window.gtag('event',event,{page_path:location.pathname,transport_type:'beacon'});}catch{/* GA4 es opcional. */}
  try{
    const ref=document.referrer?new URL(document.referrer).hostname:'';
    const body=JSON.stringify({e:event,p:location.pathname,l:language,r:ref&&ref!==location.hostname?ref:''});
    if(!(navigator.sendBeacon&&navigator.sendBeacon(endpoint,new Blob([body],{type:'text/plain'}))))fetch(endpoint,{method:'POST',body,keepalive:true,headers:{'content-type':'text/plain'}}).catch(()=>{});
  }catch{/* La medición nunca debe romper la web. */}
}
function eventFor(link){
  const href=link.getAttribute('href')||'';
  if(link.id==='offers-channel-link')return 'ofertas_whatsapp';
  if(link.id==='reminder-channel-link')return 'ofertas_whatsapp_aviso';
  if(link.dataset.event)return link.dataset.event;
  if(href.includes('instagram.com'))return 'instagram';
  if(href.includes('facebook.com'))return 'facebook';
  if(!href.includes('wa.me'))return null;
  if(link.classList.contains('sw-send'))return 'dulces_pedido';
  const ref=decodeURIComponent(href).match(/Ref\.\s*(\d+)/);
  if(link.classList.contains('sw-btn')&&ref)return `dulce_ref_${ref[1]}`;
  if(link.classList.contains('wa-float'))return 'whatsapp_flotante';
  if(link.classList.contains('ft-cta'))return 'whatsapp_footer';
  if(link.classList.contains('local-wa'))return 'whatsapp_contacto';
  if(link.closest('.hero-actions'))return 'whatsapp_hero';
  return 'whatsapp_enlace';
}
document.addEventListener('click',event=>{
  const link=event.target.closest&&event.target.closest('a[href]');
  const name=link&&eventFor(link);
  if(name)send(name);
  const sweet=event.target.closest&&event.target.closest('button.sw-add');   // caja de dulces añadida al pedido
  const num=sweet&&(sweet.dataset.ref||'').match(/\d+/);
  if(num)send(`dulce_ref_${num[0]}`);
},true);
const nativeOpen=window.open;
window.open=function(url,...rest){
  if(typeof url==='string'&&url.includes('wa.me'))send('pedido_carrito');
  return nativeOpen.call(this,url,...rest);
};
// Embudo del carrito de platos (sin datos personales): plato añadido, carrito abierto con algo dentro, intento de pedido.
document.addEventListener('spice:added',e=>send(('plato_'+String(e.detail||'')).toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,40)));
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-open-cart]');
  if(b&&Number(b.querySelector('[data-count]')?.textContent||0)>0)send('carrito_abierto');
},true);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#order-button'))send('carrito_intento');},true);
// Motivo por el que no se pudo enviar (error_hora, error_nombre…): solo el código, nunca lo que escribió el cliente.
document.addEventListener('spice:order-error',e=>send(('error_'+String(e.detail||'')).toLowerCase().replace(/[^a-z0-9_]/g,'_').slice(0,40)));
send('pageview');
