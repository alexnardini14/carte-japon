// Garde l'appli (page, scripts, lieux) en cache pour l'ouvrir même sans réseau.
const C='pvt-japon-v12';
const SHELL=['./','index.html','app.js','sync.js','config.js','data/places.json','data/checklist.json','data/idees.json','data/saisons.json','icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // polices et bibliothèque Mapbox (adresses fixes) : cache d'abord
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||(u.hostname==='api.mapbox.com'&&u.pathname.startsWith('/mapbox-gl-js/'))){
    e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})));return}
  if(u.origin!==location.origin)return;
  // réseau d'abord (données à jour), cache si hors ligne
  e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request)))});
