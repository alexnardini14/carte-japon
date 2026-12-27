// ---- Icônes ----
const S = (d,w=2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  manger:S('<path d="M8 3l3 18M16 3l-3 18"/>',2.2),
  activite:S('<path d="M3 6c6 1 12 1 18 0M5 10h14M7.5 6.5V21M16.5 6.5V21"/>',2.2),
  shopping:S('<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',2.2),
  hotel:S('<path d="M3 19V7M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6M7 12h.01"/>',2.2),
  voiture:S('<path d="M4 16v-4l2.5-5h11l2.5 5v4zM7 16v3M17 16v3M4 12h16"/>',2.2),
  reel:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>',
  trier:S('<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7M12 17h.01"/>',2.4),
  search:S('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  home:S('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'),
  map:S('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  near:S('<path d="M3 11l18-8-8 18-2-8z"/>'),
  trip:S('<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9l1.5 1.5L12 8M8 15l1.5 1.5L12 14M14 9.5h3M14 15.5h3"/>'),
  idea:S('<path d="M9 18h6M10 21h4M8.5 14.5a6 6 0 1 1 7 0c-.7.6-1 1.2-1 2h-5c0-.8-.3-1.4-1-2z"/>'),
  plus:S('<path d="M12 5v14M5 12h14"/>',2.4),
  expand:S('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  loc:S('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  close:S('<path d="M6 6l12 12M18 6L6 18"/>',2.4),
  chev:S('<path d="M9 6l6 6-6 6"/>',2.4)
};
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=I[el.dataset.i]);
['mqx','hqx','addClose'].forEach(id=>document.getElementById(id).innerHTML=I.close);

const CATS = [
  {id:'manger',label:'Manger'},{id:'activite',label:'Activités'},{id:'shopping',label:'Shopping'},
  {id:'hotel',label:'Hôtels'},{id:'voiture',label:'Location voiture'},{id:'reel',label:'Reels'},{id:'trier',label:'À trier'}
];
const CATNAME = Object.fromEntries(CATS.map(c=>[c.id,c.label]));
const SUBS = {ramen:'Ramen',sushi:'Sushi',cafe:'Café',dessert:'Dessert',viande:'Viande',washoku:'Washoku',yoshoku:'Yōshoku',vege:'Végé',autre:'Autre'};
const color = id => `var(--c-${id})`;
const $ = id => document.getElementById(id);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const placeName = p => p.name || 'Lieu sans nom';
// Nom affiché sans sa version japonaise entre parenthèses, et nom japonais à montrer sur place
const JP=/[\u3040-\u30ff\u3400-\u9fff]/;
const shortName = p => placeName(p).replace(/\s*[(（]([^()（）]*)[)）]\s*$/,(m,x)=>JP.test(x)?'':m)||placeName(p);
const jpName = p => {const n=placeName(p),m=n.match(/[(（]([^()（）]*)[)）]\s*$/);return m&&JP.test(m[1])?m[1]:JP.test(n)?n:''};
const plural = (n,a,b) => n+' '+(n>1?b:a);

// ---- Données gardées sur ce téléphone ----
const store = {
  get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}},
  raw(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){toast('Impossible d’enregistrer sur ce téléphone')}},
  set(k,v){this.raw(k,v);if(window.onSaved&&(k===LOCAL_KEY||k===ST_KEY||k===CK_KEY))window.onSaved()}
};
const LOCAL_KEY='pvt-japon-ajouts', ST_KEY='pvt-japon-statuts', CK_KEY='pvt-japon-checklist', OPEN_KEY='pvt-japon-ouverts';
let PLACES=[], CHECK=null, IDEAS=null, SEASONS={}, ready=false;
const ST = store.get(ST_KEY,{});     // id du lieu -> 'fait' | 'envie'
const DONE = store.get(CK_KEY,{});   // id de tâche -> true
const loadLocal = () => {const a=store.get(LOCAL_KEY,[]);return Array.isArray(a)?a.filter(p=>p&&isFinite(p.lat)&&isFinite(p.lng)):[]};
const saveLocal = () => store.set(LOCAL_KEY,PLACES.filter(p=>p.local).map(({_i,...p})=>p));
const status = p => ST[p.id]||'';
function setStatus(p,s){if(ST[p.id]===s)delete ST[p.id];else ST[p.id]=s;store.set(ST_KEY,ST);drawPlaces()}
const badge = p => status(p)==='fait'?'<span class="badge fait">Fait</span>':status(p)==='envie'?'<span class="badge envie">Envie</span>':'';

// ---- Filtres de la carte ----
// Rien de coché = tout. Sinon, seulement ce qui est coché : 'manger', 'activite'… ou une cuisine, 'sub:ramen'.
let mapQuery='';
const picked=new Set();
const pickOk = p => !picked.size || picked.has(p.cat) || (p.cat==='manger'&&(p.sub||[]).some(s=>picked.has('sub:'+s)));
const hay = p => fold(placeName(p)+' '+(p.city||'')+' '+(p.note||'')+' '+CATNAME[p.cat]+' '+(p.sub||[]).map(s=>SUBS[s]).join(' '));
const visible = p => pickOk(p) && (!mapQuery || hay(p).includes(mapQuery));

// ---- Navigation par onglets ----
let tab='home';
function go(t){
  tab=t;
  ['home','near','ideas','trip'].forEach(s=>$('s-'+s).hidden=s!==t);
  $('s-add').hidden=$('s-season').hidden=true;$('hdock').hidden=t!=='home';$('mdock').hidden=t!=='map';
  document.querySelectorAll('.tabbar button').forEach(b=>{if(b.dataset.tab===t)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(t==='map'){if(!hasMap)noMap();map.resize()}else closePopup();
  if(t==='home')renderHome();
  if(t==='near')renderNear(true);
  if(t==='ideas')renderIdeas();
  if(t==='trip')renderTrip();
}
$('tabbar').onclick=e=>{const b=e.target.closest('button');if(b){if(placing)endPlacing(true);go(b.dataset.tab)}};

// ---- Carte ----
// Sans réseau (ou sans WebGL), Mapbox manque : les autres onglets doivent marcher quand même.
const BASE={lightPreset:'day',showPointOfInterestLabels:false,showTransitLabels:true,
  colorWater:'#8fd6ee',colorLand:'#fff4b8',colorGreenspace:'#cfe5a0',colorCommercial:'#ffe9b0',colorIndustrial:'#f6e6bd',
  colorRoads:'#ffffff',colorTrunks:'#ffd3a1',colorMotorways:'#ffb27d',colorPlaceLabels:'#2a1533',colorAdminBoundaries:'#b58aa8'};
let map=null;
try{
  mapboxgl.accessToken = MAPBOX_TOKEN;
  map = new mapboxgl.Map({container:'map',style:'mapbox://styles/mapbox/standard',center:[137.5,36.2],zoom:4.6,minZoom:3.5,
    language:'fr',attributionControl:false,pitchWithRotate:false,dragRotate:false,config:{basemap:BASE}});
}catch(e){map=null}
const hasMap=!!map;
let geo={trigger(){}};
if(hasMap){
  map.touchZoomRotate.disableRotation();
  map.addControl(new mapboxgl.AttributionControl({compact:true}),'bottom-left');
  geo = new mapboxgl.GeolocateControl({positionOptions:{enableHighAccuracy:true},trackUserLocation:true,showUserHeading:true});
  map.addControl(geo,'bottom-right');
}else{
  map=new Proxy({},{get:()=>()=>undefined});
  document.body.classList.add('sans-carte');
  $('fabs').hidden=true;
}
function noMap(){if(document.querySelector('.nomap'))return;const d=document.createElement('div');d.className='nomap';
  d.innerHTML='<span>La carte a besoin d’internet.<br>Tes listes marchent quand même.</span><button class="b pri" type="button">Réessayer</button>';
  d.querySelector('button').onclick=()=>location.reload();$('map').after(d)}
map.on('error',e=>{if([401,403].includes(e&&e.error&&e.error.status))toast('La clé Mapbox est refusée')});
const pad = () => ({top:($('mtop').getBoundingClientRect().bottom||120)+10,bottom:90,left:30,right:70});

function placesFC(){return {type:'FeatureCollection',features:PLACES.filter(visible).map(p=>({type:'Feature',
  properties:{i:p._i,cat:p.cat,name:shortName(p),st:status(p)},geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))}}
const FONT=['DIN Pro Medium','Arial Unicode MS Regular'];
let layersReady=false;
function drawPlaces(){const s=map.getSource('places');if(s)s.setData(placesFC());
  $('count').textContent=plural(PLACES.filter(visible).length,'lieu affiché','lieux affichés')}
function setupLayers(){
  if(layersReady)return;layersReady=true;
  const col=Object.fromEntries(CATS.map(c=>[c.id,css('--c-'+c.id)||'#888'])),match=['match',['get','cat'],...Object.entries(col).flat(),'#888'];
  map.addSource('places',{type:'geojson',data:placesFC(),cluster:true,clusterRadius:44,clusterMaxZoom:14,
    clusterProperties:Object.fromEntries(CATS.map(c=>['n_'+c.id,['+',['case',['==',['get','cat'],c.id],1,0]]]))});
  // Couleur d'une bulle = catégorie la plus présente dedans
  const dom=['case'];CATS.forEach(c=>{dom.push(['all',...CATS.filter(o=>o.id!==c.id).map(o=>['>=',['get','n_'+c.id],['get','n_'+o.id]])],col[c.id])});dom.push('#555');
  map.addLayer({id:'clusters',type:'circle',source:'places',filter:['has','point_count'],paint:{'circle-color':dom,'circle-opacity':1,
    'circle-radius':['step',['get','point_count'],16,10,20,50,24,150,29],'circle-stroke-width':4,'circle-stroke-color':'#fff'}});
  map.addLayer({id:'cluster-count',type:'symbol',source:'places',filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-font':FONT,'text-size':13,'text-allow-overlap':true},paint:{'text-color':'#fff'}});
  // Point : contour foncé = envie, point pâle = déjà fait
  map.addLayer({id:'points',type:'circle',source:'places',filter:['!',['has','point_count']],paint:{'circle-color':match,
    'circle-radius':['interpolate',['linear'],['zoom'],8,8,15,11],
    'circle-opacity':['case',['==',['get','st'],'fait'],.4,1],
    'circle-stroke-width':['case',['==',['get','st'],'envie'],4,3],
    'circle-stroke-color':['case',['==',['get','st'],'envie'],css('--ink')||'#2a1533','#fff']}});
  map.addLayer({id:'labels',type:'symbol',source:'places',filter:['!',['has','point_count']],minzoom:12.5,layout:{'text-field':['get','name'],'text-font':FONT,'text-size':12,
    'text-offset':[0,1.1],'text-anchor':'top','text-max-width':10,'text-optional':true},paint:{'text-color':'#2a1533','text-halo-color':'#ffffff','text-halo-width':1.6}});
  map.on('click','clusters',e=>{if(placing)return;const f=e.features[0];
    map.getSource('places').getClusterExpansionZoom(f.properties.cluster_id,(err,z)=>{if(!err)map.easeTo({center:f.geometry.coordinates,zoom:Math.min(z+.3,16),padding:pad()})})});
  map.on('click','points',e=>{if(placing)return;const p=PLACES[e.features[0].properties.i];if(p)openPopup(p)});
  ['clusters','points'].forEach(l=>{map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',l,()=>map.getCanvas().style.cursor='')});
  drawPlaces();
}

// ---- Bulle d'un lieu (au-dessus du point, plus de panneau en bas) ----
let popup=null;
// Quand une fiche est ouverte, les filtres et boutons s'effacent pour lui laisser la place
function setPopup(p){popup=p;document.body.classList.toggle('fiche',!!p)}
function closePopup(){if(popup){const p=popup;setPopup(null);p.remove()}}
function googleLink(p){return p.cid?'https://maps.google.com/?cid='+encodeURIComponent(p.cid):p.q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(p.q):'https://www.google.com/maps/search/?api=1&query='+p.lat+','+p.lng}
const metaOf = p => [(p.sub||[]).map(s=>SUBS[s]).filter(Boolean).join(', ')||CATNAME[p.cat],p.city].filter(Boolean).join(' · ');
function popHTML(p){
  const link=p.url&&/^https:\/\//.test(p.url)&&!/google\.[a-z.]+\/maps|maps\.app\.goo\.gl/.test(p.url);
  const see=!link?'':/^https:\/\/(www\.)?instagram\.com\//.test(p.url)?'Voir sur Insta':/^https:\/\/(\w+\.)?tiktok\.com\//.test(p.url)?'Voir sur TikTok':'Lien';
  const video=link&&/instagram\.com\/(\w+\/)?reels?\/|tiktok\.com\//.test(p.url);
  const img=/^photos\/[\w-]+\.(jpe?g|webp|png)$/.test(p.photo||'')?`<img src="${p.photo}" alt="">`:'';
  const photo=img&&(link?`<a class="ph" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="${see}">${img}${video?`<span class="play">${I.reel}</span>`:''}</a>`:`<div class="ph">${img}</div>`);
  const jp=jpName(p),same=jp===shortName(p);
  return `<div class="pop">${photo}<h3>${esc(shortName(p))}</h3><div class="meta"><span class="dot" style="background:${color(p.cat)}"></span>${esc(metaOf(p))}</div>
  ${seasonLine(p)}
  ${p.note?`<p>${esc(p.note)}</p>`:''}
  ${jp?`<button class="jp" type="button" data-jp="1"><span lang="ja">${same?'':esc(jp)}</span><small>Montrer en grand</small></button>`:''}
  <div class="acts"><a class="b pri" href="${esc(googleLink(p))}" target="_blank" rel="noopener">Y aller</a>
  <button class="b envie" type="button" data-s="envie" aria-pressed="${status(p)==='envie'}">Envie ★</button>
  <button class="b fait" type="button" data-s="fait" aria-pressed="${status(p)==='fait'}">Fait ✓</button>
  ${link?`<a class="b" href="${esc(p.url)}" target="_blank" rel="noopener">${see}</a>`:''}
  ${(p.more||[]).filter(u=>/^https:\/\//.test(u)).map((u,i)=>`<a class="b" href="${esc(u)}" target="_blank" rel="noopener">Post ${i+2}</a>`).join('')}
  ${p.local?`<button class="b" type="button" data-del="1">Supprimer</button>`:''}</div></div>`}
// ---- C'est la saison : data/saisons.json, id du lieu -> {m: mois conseillés, f: mois fermés, t: texte} ----
const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const thisMonth=()=>new Date().getMonth()+1;
const inSeason=(m,k)=>PLACES.filter(p=>SEASONS[p.id]&&(SEASONS[p.id][k]||[]).includes(m));
function seasonLine(p){const s=SEASONS[p.id];if(!s)return '';const m=thisMonth(),shut=(s.f||[]).includes(m),good=s.m.includes(m);
  return `<div class="sea${shut?' shut':good?' good':''}">${shut?'<b>Fermé en ce moment.</b> ':good?'<b>C’est la saison.</b> ':''}${esc(s.t)}</div>`}
let seaMonth=0;
function seasonTile(){const m=thisMonth(),l=inSeason(m,'m'),de=/^[ao]/.test(MONTHS[m-1])?'d’':'de ';
  if(!Object.keys(SEASONS).length)return '';
  return `<button class="seatile" type="button" id="seaOpen"><span><b>C’est la saison</b><span>${l.length?plural(l.length,'lieu','lieux')+' au mois '+de+MONTHS[m-1]:'Que voir, mois par mois'}</span></span><span class="pics">${l.filter(p=>pic(p.photo)).slice(0,3).map(p=>pic(p.photo)).join('')}</span></button>`}
function openSeason(){seaMonth=thisMonth();$('s-season').hidden=false;$('hdock').hidden=true;$('s-season').scrollTop=0;renderSeason();
  const b=$('seaSeg').querySelector('[aria-pressed="true"]');if(b)$('seaSeg').scrollLeft=b.offsetLeft-16}
function renderSeason(){
  $('seaSeg').innerHTML=[9,10,11,12,1,2,3,4,5,6,7,8].map(m=>`<button type="button" data-m="${m}" aria-pressed="${m===seaMonth}">${MONTHS[m-1]}</button>`).join('');
  const card=p=>`<button class="seacard row" type="button" data-id="${esc(p.id)}">${pic(p.photo)||`<span class="ic" style="background:${color(p.cat)}">${I[p.cat]||''}</span>`}<span class="txt"><b>${esc(shortName(p))}</b><span class="m">${esc(p.city||'')}${badge(p)}</span><span class="why">${esc(SEASONS[p.id].t)}</span></span></button>`;
  const l=inSeason(seaMonth,'m'),f=inSeason(seaMonth,'f');
  $('seaBody').innerHTML=(l.length?`<div class="list">${l.map(card).join('')}</div>`:'<div class="empty">Aucune de tes fiches ne parle de ce mois-ci.</div>')
    +(f.length?`<h2>Fermé ce mois-ci</h2><div class="list">${f.map(card).join('')}</div>`:'')
    +'<p class="note">D’après les notes de tes lieux. Les dates changent un peu chaque année, vérifie avant d’y aller.</p>';
  bindRows($('seaBody'))}
$('seaSeg').onclick=e=>{const b=e.target.closest('button');if(b){seaMonth=+b.dataset.m;renderSeason()}};
$('seaClose').innerHTML=I.close;
$('seaClose').onclick=()=>go('home');
function showBig(t){const d=document.createElement('button');d.type='button';d.className='show'+(t.length>12?' long':'');
  d.innerHTML=`<b lang="ja">${esc(t)}</b><span>Touche l’écran pour fermer</span>`;d.onclick=()=>d.remove();document.body.appendChild(d);d.focus()}
function openPopup(p){
  closePopup();
  let el;
  if(hasMap){
    const pp=new mapboxgl.Popup({anchor:'bottom',offset:16,maxWidth:'none',focusAfterOpen:false}).setLngLat([p.lng,p.lat]).setHTML(popHTML(p)).addTo(map);
    setPopup(pp);pp.on('close',()=>{if(popup===pp)setPopup(null)});
    el=pp.getElement();
  }else{
    el=document.createElement('div');el.className='card-off';el.innerHTML=popHTML(p);document.body.appendChild(el);setPopup(el);
  }
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.jp)showBig(jpName(p));
    if(b.dataset.s){setStatus(p,b.dataset.s);el.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',status(p)===x.dataset.s));
      if(status(p))toast(status(p)==='fait'?'Marqué comme fait':'Ajouté à tes envies')}
    if(b.dataset.del){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Confirmer';return}
      closePopup();PLACES=PLACES.filter(x=>x!==p);delete ST[p.id];store.set(ST_KEY,ST);reindex();saveLocal();refreshAll();toast('Lieu supprimé')}});
  // recentre en laissant la place à la bulle au-dessus du point
  const h=el.firstElementChild?Math.max(...[...el.children].map(c=>c.offsetHeight)):200;
  const P={top:16,bottom:100},room=innerHeight-P.top-P.bottom-90;
  map.easeTo({center:[p.lng,p.lat],padding:{top:P.top+Math.min(h,Math.max(room,0)),bottom:P.bottom,left:0,right:0},duration:450});
}
// Depuis une liste : on passe sur la carte et on ouvre la bulle
function showOnMap(p){
  if(!visible(p)){picked.clear();mapQuery='';$('mq').value='';$('mqx').hidden=true;mDock();drawPlaces();renderChips()}
  go('map');
  map.jumpTo({center:[p.lng,p.lat],zoom:Math.max(map.getZoom(),15.5)});
  openPopup(p);
}

// ---- Filtres (puces) ----
const count = id => PLACES.filter(p=>p.cat===id).length;
const chip=(key,label,n,pressed,dot='')=>`<button class="chip" type="button" data-f="${key}" aria-pressed="${pressed}">${dot}${label}${n===''?'':`<span class="n">${n}</span>`}</button>`;
function renderChips(){
  $('chips').innerHTML=chip('','Tout','',!picked.size)+CATS.filter(c=>count(c.id)>0).map(c=>chip(c.id,c.label,count(c.id),picked.has(c.id),`<span class="dot" style="background:${color(c.id)}"></span>`)).join('');
  const nb=k=>PLACES.filter(p=>p.cat==='manger'&&(p.sub||[]).includes(k)).length;
  $('subchips').innerHTML=Object.keys(SUBS).filter(nb).map(k=>chip('sub:'+k,SUBS[k],nb(k),picked.has('sub:'+k))).join('')}
function refreshAll(){drawPlaces();renderChips();if(tab==='home')renderHome();if(tab==='near')renderNear();if(tab==='ideas')renderIdeas();if(tab==='trip')renderTrip()}
$('mtop').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;const f=b.dataset.f;
  if(!f)picked.clear();
  else if(picked.has(f))picked.delete(f);
  else{
    // une cuisine précise remplace « Manger », et inversement
    if(f.startsWith('sub:'))picked.delete('manger');
    if(f==='manger')[...picked].forEach(k=>{if(k.startsWith('sub:'))picked.delete(k)});
    picked.add(f)}
  closePopup();drawPlaces();renderChips();if(picked.size)showMatches()};
// Si aucun lieu coché n'est à l'écran, la carte va les chercher
function showMatches(){if(!hasMap)return;const r=PLACES.filter(visible);if(!r.length)return;
  const v=map.getBounds();if(r.some(p=>v.contains([p.lng,p.lat])))return;
  const b=new mapboxgl.LngLatBounds();r.forEach(p=>b.extend([p.lng,p.lat]));map.fitBounds(b,{padding:pad(),maxZoom:15,duration:700})}

// Recherche sur la carte
let mt,ht;
$('mq').addEventListener('input',()=>{$('mqx').hidden=!$('mq').value;clearTimeout(mt);mt=setTimeout(()=>{mapQuery=fold($('mq').value.trim());closePopup();drawPlaces()},150)});
$('mq').addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();clearTimeout(mt);mapQuery=fold($('mq').value.trim());drawPlaces();$('mq').blur();
  const r=PLACES.filter(visible);if(!r.length){toast('Aucun lieu ne correspond');return}
  if(r.length===1||!hasMap){showOnMap(r[0]);return}
  const b=new mapboxgl.LngLatBounds();r.forEach(p=>b.extend([p.lng,p.lat]));map.fitBounds(b,{padding:pad(),maxZoom:15,duration:900})});
$('mqx').onclick=()=>{$('mq').value='';$('mqx').hidden=true;mapQuery='';drawPlaces();mDock()};
$('fitAll').onclick=()=>{closePopup();map.flyTo({center:[137.5,36.2],zoom:4.6,duration:900})};
$('locBtn').onclick=()=>geo.trigger();

// ---- Accueil : tes villes ----
let homeQuery='';
const CITY_MIN=5;
// Étiquettes de villes : [fond, texte, dessin]. Une ville sans dessin prend le soleil levant.
const W='#fff',K='#2a1533',RD='#d92818',BL='#2450c8',YE='#ffcf24',SK='#8fd6ee',SA='#fff4b8',PK='#ffb8c6';
const ART={
  Tokyo:[RD,W,`<circle cx="250" cy="92" r="66" fill="${YE}"/><path d="M250 14l5 40 9 46 26 86h-22l-10-36h-16l-10 36h-22l26-86 9-46z" fill="${W}"/><path d="M236 100h28v9h-28zM240 62h20v7h-20z" fill="${BL}"/><path d="M0 186v-30h34v-22h30v34h26v-20h30v24h38v14zM302 186v-44h24v18h22v26z" fill="#a81a0d"/>`],
  Kyoto:[YE,K,`<path d="M0 140v-22q80-26 163 0v22z" fill="#e79a00"/><path d="M38 62q46 9 92 0l5 13q-51 7-102 0zM50 87h68v8H50zM56 74h10l-3 66H52zM102 74h10l4 66h-11zM80 75h8v13h-8z" fill="${RD}"/>`],
  Osaka:[BL,W,`<path d="M12 96h140l-12 38H24z" fill="${W}"/><g fill="#c9702b"><circle cx="48" cy="92" r="22"/><circle cx="84" cy="92" r="22"/><circle cx="120" cy="92" r="22"/></g><path d="M30 84q8-16 20-13t16 13q-9 9-18 1-9 9-18-1zM66 84q8-16 20-13t16 13q-9 9-18 1-9 9-18-1zM102 84q8-16 20-13t16 13q-9 9-18 1-9 9-18-1z" fill="#5e2412"/><path d="M120 76l18-34" stroke="${YE}" stroke-width="4" stroke-linecap="round"/><path d="M14 104h136l-10 30H24z" fill="${PK}"/>`],
  Kanagawa:[SA,K,`<circle cx="122" cy="70" r="20" fill="${RD}"/><path d="M0 140V96q22-34 58-30 28 5 26 28-12-14-26-6 6 26 40 24 36-3 65-14v42z" fill="${BL}"/><path d="M0 96q22-34 58-30 28 5 26 28-12-14-26-6-30-10-58 22z" fill="${W}"/>`],
  Nara:['#ff8f6e',K,`<path d="M62 74q-20-4-20-24M52 66l-15-1M101 74q20-4 20-24M111 66l15-1" fill="none" stroke="#7a3a1c" stroke-width="5" stroke-linecap="round"/><path d="M58 84L34 78q4 18 24 18zM105 84l24-6q-4 18-24 18z" fill="#a5562c"/><path d="M56 78q25-14 51 0l-8 46q-17 22-35 0z" fill="#c9702b"/><path d="M69 112q12-9 25 0l-3 14q-10 11-19 0z" fill="${SA}"/><path d="M75 113h13l-6 8z" fill="${K}"/><circle cx="68" cy="96" r="4" fill="${K}"/><circle cx="95" cy="96" r="4" fill="${K}"/>`],
  Saitama:['#c8b6f2',K,`<circle cx="30" cy="84" r="15" fill="${SA}"/><path d="M66 140l5-64h44l5 64z" fill="#7a3a1c"/><path d="M58 78l12-18h46l12 18zM64 112l6-11h46l6 11z" fill="${K}"/><path d="M85 82h16v12q-8 7-16 0z" fill="${YE}"/><path d="M84 122h18v18H84z" fill="${SA}"/><path d="M0 140v-20h44v-10h12v30zM130 140v-26h33v26z" fill="#8a73c4"/>`],
  Hokkaido:[SK,K,`<path d="M0 140l58-68q10-8 20 0l85 68z" fill="${BL}"/><path d="M37 97l21-25q10-8 20 0l30 24-15-3-10 10-13-9-12 11-9-10z" fill="${W}"/><path d="M0 140v-10q80-18 163 0v10z" fill="${W}"/>`],
  Nagano:[W,K,`<path d="M0 122q82-14 163 0v18H0z" fill="${SK}"/><path d="M42 126q-4-66 40-66t40 66z" fill="#a5562c"/><circle cx="43" cy="92" r="9" fill="${RD}"/><circle cx="121" cy="92" r="9" fill="${RD}"/><path d="M82 78q24-12 26 12 0 28-26 28T56 90q2-24 26-12z" fill="#ff7a66"/><path d="M66 93q5-6 10 0M88 93q5-6 10 0M75 106q7 5 14 0" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/><path d="M66 62q16-12 32 0l-3 8H69z" fill="${W}" stroke="${SK}" stroke-width="3"/><path d="M0 128q20-7 40 0t40 0 40 0 43 0v12H0z" fill="${BL}"/>`],
  Yamanashi:[BL,W,`<path d="M4 140L64 72q18-10 36 0l63 68z" fill="${RD}"/><path d="M45 93l19-21q18-10 36 0l20 21-14-3-10 9-14-9-13 10-10-9z" fill="${W}"/><path d="M0 118h46a7 7 0 0 1 0 14H0zM163 106h-34a6 6 0 0 0 0 12h34z" fill="${PK}"/>`],
  Ishikawa:[SK,K,`<path d="M0 122q82-12 163 0v18H0z" fill="${BL}"/><path d="M78 98q-26 6-34 40M88 98q22 4 28 26" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M54 76q29-24 58 0l5 7H49z" fill="${K}"/><path d="M66 83h34v15H66z" fill="${YE}"/><path d="M60 97h46v7H60zM79 54h8v12h-8z" fill="${K}"/>`],
  Toyama:[BL,W,`<path d="M0 60l52 26 14 54H0zM163 60l-52 26-14 54h66z" fill="${W}"/><path d="M52 86l14 54H48zM111 86l-14 54h18z" fill="${SK}"/><rect x="66" y="98" width="31" height="34" rx="5" fill="${RD}"/><path d="M70 103h23v12H70z" fill="${SA}"/><circle cx="73" cy="124" r="3" fill="${YE}"/><circle cx="90" cy="124" r="3" fill="${YE}"/>`],
  Kumamoto:[RD,W,`<path d="M26 140l12-24h88l12 24z" fill="#8f7f97"/><path d="M46 116V98h72v18zM60 90V76h44v14z" fill="${W}"/><path d="M36 101l14-13h64l14 13zM50 79l14-14h36l14 14z" fill="${K}"/><path d="M56 106h10v6H56zM77 106h10v6H77zM98 106h10v6H98z" fill="${K}"/>`],
  Oita:[SA,K,`<path d="M56 100q-12-13 0-24t0-20M82 100q-12-13 0-24t0-20M108 100q-12-13 0-24t0-20" fill="none" stroke="${RD}" stroke-width="7" stroke-linecap="round"/><path d="M20 104h124q-4 34-62 34t-62-34z" fill="${RD}"/><path d="M30 107h104q-4 10-52 10t-52-10z" fill="${SK}"/>`],
  Hyogo:[YE,K,`<path d="M0 124q82-10 163 0v16H0z" fill="${BL}"/><path d="M62 60h40q-22 34 6 72H56q28-38 6-72z" fill="${RD}"/><path d="M67 72h30M72 88h20M69 106h26M62 122h40" stroke="${W}" stroke-width="3"/><path d="M58 54h48v8H58z" fill="${K}"/><path d="M116 116h40l-8 12h-26z" fill="${W}"/>`],
  '*':['#ff8f6e',K,`<path d="M66 78V66q0-6 6-6h24q6 0 6 6v12" fill="none" stroke="${K}" stroke-width="6"/><rect x="34" y="76" width="100" height="56" rx="9" fill="${BL}"/><path d="M50 76h9v56h-9zM109 76h9v56h-9z" fill="${YE}"/><circle cx="84" cy="104" r="13" fill="${W}"/><circle cx="84" cy="104" r="7" fill="${RD}"/>`]
};
const SUN=[SK,K,`<circle cx="82" cy="132" r="40" fill="${RD}"/><path d="M82 84V66M44 96L32 82M120 96l12-14M30 124H12M134 124h18" stroke="${RD}" stroke-width="7" stroke-linecap="round"/>`];
function tileHTML(key,label,n,big){const [bg,fg,art]=ART[key]||SUN,wide=key==='Tokyo';
  return `<button class="tile${big?' big':''}" type="button" data-city="${esc(key)}" style="background:${bg};color:${fg}"><svg viewBox="${wide?'0 0 348 186':'0 0 163 140'}" preserveAspectRatio="${big&&!wide?'xMaxYMax meet':'xMidYMax slice'}" aria-hidden="true">${art}</svg><span class="tt"><b>${esc(label)}</b><span>${plural(n,'lieu','lieux')}</span></span></button>`}
function rowHTML(p,right=''){const meta=[(p.sub||[]).map(s=>SUBS[s]).filter(Boolean)[0]||CATNAME[p.cat],p.city].filter(Boolean).join(' · ');
  return `<button class="row" type="button" data-id="${esc(p.id)}"><span class="ic" style="background:${color(p.cat)}">${I[p.cat]||''}</span><span class="txt"><b>${esc(shortName(p))}</b><span class="m">${esc(meta)}${badge(p)}</span></span>${right?`<em>${right}</em>`:''}</button>`}
function bindRows(root){root.querySelectorAll('.row[data-id]').forEach(el=>el.onclick=()=>{const p=PLACES.find(x=>String(x.id)===el.dataset.id);if(p)showOnMap(p)})}
let homeAreas={};
function renderHome(){
  const el=$('homeBody');
  const now=new Date(),left=(2027-now.getFullYear())*12+8-now.getMonth()-(now.getDate()>1?1:0);
  $('homeSub').textContent=(left>1?`Le Japon dans ${left} mois, `:'PVT Japon, ')+plural(PLACES.length,'lieu en poche','lieux en poche');
  if(homeQuery){
    const r=PLACES.filter(p=>hay(p).includes(homeQuery)).sort((a,b)=>placeName(a).localeCompare(placeName(b),'fr'));
    el.innerHTML=`<p class="note">${plural(r.length,'résultat','résultats')}</p>`+(r.length?`<div class="list">${r.slice(0,100).map(p=>rowHTML(p)).join('')}</div>`:'<div class="empty">Aucun lieu ne correspond. Essaie un autre mot.</div>')+(r.length>100?'<p class="note">Les 100 premiers sont affichés. Précise ta recherche pour voir les autres.</p>':'');
    bindRows(el);return}
  const by={};PLACES.forEach(p=>{const c=p.city||'';(by[c]=by[c]||[]).push(p)});
  const cities=Object.entries(by).filter(([c,l])=>c&&l.length>=CITY_MIN).sort((a,b)=>b[1].length-a[1].length);
  const rest=Object.entries(by).filter(([c,l])=>!c||l.length<CITY_MIN).flatMap(([,l])=>l);
  homeAreas=Object.fromEntries(cities);homeAreas['*']=rest;
  el.innerHTML=`${seasonTile()}<div class="tiles">${cities.map(([c,l],i)=>tileHTML(c,c,l.length,i===0)).join('')}${rest.length?tileHTML('*','Ailleurs',rest.length):''}</div>`;
  if($('seaOpen'))$('seaOpen').onclick=openSeason;
  el.querySelectorAll('.tile').forEach(t=>t.onclick=()=>openArea(homeAreas[t.dataset.city]));
}
function openArea(list){if(!list||!list.length)return;go('map');closePopup();if(!hasMap)return;
  picked.clear();drawPlaces();renderChips();
  const b=new mapboxgl.LngLatBounds();list.forEach(p=>b.extend([p.lng,p.lat]));
  map.fitBounds(b,{padding:pad(),maxZoom:14,duration:0})}
// La recherche monte en haut tant qu'on écrit, sinon le clavier la cacherait
function dock(input,box,also,cls){const set=()=>{const up=document.activeElement===input||!!input.value;box.classList.toggle('up',up);also.classList.toggle(cls,up)};
  input.addEventListener('focus',set);input.addEventListener('input',set);input.addEventListener('blur',()=>setTimeout(set,250));return set}
const hDock=dock($('hq'),$('hdock'),$('s-home'),'searching'),mDock=dock($('mq'),$('mdock'),$('mtop'),'up');
$('hq').addEventListener('input',()=>{$('hqx').hidden=!$('hq').value;clearTimeout(ht);ht=setTimeout(()=>{homeQuery=fold($('hq').value.trim());renderHome()},150)});
$('hq').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('hq').blur()}});
$('hqx').onclick=()=>{$('hq').value='';$('hqx').hidden=true;homeQuery='';renderHome();hDock()};

// ---- Autour de moi ----
let me=null, meAt=0, nearCat='all', locating=false;
const SEGS=[['all','Tout'],['manger','Manger'],['activite','Activités'],['shopping','Shopping'],['envie','Mes envies']];
function km(a,b){const R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r;
  const h=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
const fmt = d => d<1?Math.max(10,Math.round(d*100)*10)+' m':d<10?d.toFixed(1).replace('.',',')+' km':Math.round(d)+' km';
function locate(){if(locating)return;if(!navigator.geolocation){nearMsg('Ton téléphone ne donne pas sa position.');return}
  locating=true;
  navigator.geolocation.getCurrentPosition(pos=>{locating=false;me={lat:pos.coords.latitude,lng:pos.coords.longitude};meAt=Date.now();if(tab==='near')renderNear()},
    err=>{locating=false;if(!me)nearMsg(err.code===1?'Autorise la localisation pour cette appli dans les réglages du téléphone, puis reviens ici.':'Position introuvable pour l’instant. Réessaie dans un moment.',true)},
    {enableHighAccuracy:true,timeout:15000,maximumAge:60000})}
function nearMsg(t,retry){$('nearBody').innerHTML=`<div class="empty">${esc(t)}${retry?'<br><br><button class="b" id="nearRetry" type="button">Réessayer</button>':''}</div>`;
  const r=$('nearRetry');if(r)r.onclick=()=>{nearMsg('Recherche de ta position…');locate()}}
function renderNear(fresh){
  $('nearSeg').innerHTML=SEGS.map(([k,l])=>`<button type="button" data-k="${k}" aria-pressed="${nearCat===k}">${l}</button>`).join('');
  if(!me||(fresh&&Date.now()-meAt>60000)){locate();if(!me){nearMsg('Recherche de ta position…');return}}
  const list=PLACES.filter(p=>nearCat==='all'||(nearCat==='envie'?status(p)==='envie':p.cat===nearCat)).map(p=>[p,km(me,p)]).sort((a,b)=>a[1]-b[1]).slice(0,40);
  $('nearSub').textContent=list.length&&list[0][1]>50?'Tu es encore loin de tes lieux. Voici les plus proches.':'Tes lieux, du plus proche au plus loin.';
  $('nearBody').innerHTML=list.length?`<div class="list">${list.map(([p,d])=>rowHTML(p,fmt(d))).join('')}</div>`:`<div class="empty">${nearCat==='envie'?'Pas encore d’envies. Sur la carte, touche un lieu puis « Envie ★ ».':'Aucun lieu dans cette catégorie.'}</div>`;
  bindRows($('nearBody'));
}
$('nearSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;nearCat=b.dataset.k;renderNear()};

// ---- Voyage : stats, envies, checklist ----
const matches=its=>`<span class="matches" aria-hidden="true">${its.map(i=>DONE[i.id]).sort((a,b)=>!!b-!!a).map(d=>`<i${d?' class="d"':''}></i>`).join('')}</span>`;
const openSecs=new Set(store.get(OPEN_KEY,[]));
function renderTrip(){
  const el=$('tripBody');
  const envies=PLACES.filter(p=>status(p)==='envie'),faits=PLACES.filter(p=>status(p)==='fait');
  const items=CHECK?CHECK.sections.flatMap(s=>s.g.flatMap(g=>g.items)):[];
  const nDone=items.filter(i=>DONE[i.id]).length;
  const placeSec=(id,title,list,empty)=>`<details class="sec" data-sec="${id}"${openSecs.has(id)?' open':''}><summary><span class="t">${title}<small>${plural(list.length,'lieu','lieux')}</small></span><span class="chev">${I.chev}</span></summary><div class="in">${list.length?`<div class="list">${list.map(p=>rowHTML(p)).join('')}</div>`:`<p class="desc">${empty}</p>`}</div></details>`;
  el.innerHTML=`<div class="stats"><div><b>${PLACES.length}</b><span>lieux</span></div><div><b>${envies.length}</b><span>envies</span></div><div><b>${faits.length}</b><span>faits</span></div><div><b>${items.length?Math.round(100*nDone/items.length):0}%</b><span>checklist</span></div></div>
  <h2>Mes lieux</h2>
  ${placeSec('envies','Mes envies ★',envies,'Sur la carte, touche un lieu puis « Envie ★ » pour le retrouver ici.')}
  ${placeSec('faits','Déjà faits ✓',faits,'Quand tu as testé un lieu, touche « Fait ✓ » : il devient pâle sur la carte.')}
  <h2>Checklist PVT</h2>
  ${CHECK?CHECK.sections.map(s=>{const its=s.g.flatMap(g=>g.items),d=its.filter(i=>DONE[i.id]).length;
    return `<details class="sec" data-sec="${s.id}"${openSecs.has(s.id)?' open':''}><summary><span class="t">${esc(s.t)}<small>${d===its.length?'Tout est fait':d+' sur '+its.length}</small>${matches(its)}</span><span class="chev">${I.chev}</span></summary>
    <div class="in">${s.d?`<p class="desc">${esc(s.d)}</p>`:''}${s.g.map(g=>`${s.g.length>1||g.t!=='À faire'?`<div class="gt">${esc(g.t)}</div>`:''}${g.items.map(i=>`<label class="ck"><input type="checkbox" data-ck="${i.id}"${DONE[i.id]?' checked':''}><span>${esc(i.t)}</span></label>`).join('')}`).join('')}</div></details>`}).join('')
    :'<p class="note">La checklist n’a pas pu se charger. Vérifie ta connexion.</p>'}
  <p class="note">${CHECK?'D’après le '+esc(CHECK.source)+'. ':''}Tes cases cochées, envies et lieux faits sont gardés sur ce téléphone.</p>
  ${window.syncHTML?window.syncHTML():''}`;
  bindRows(el);
  el.querySelectorAll('details.sec').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)openSecs.add(d.dataset.sec);else openSecs.delete(d.dataset.sec);store.set(OPEN_KEY,[...openSecs])}));
  el.querySelectorAll('[data-ck]').forEach(c=>c.onchange=()=>{if(c.checked)DONE[c.dataset.ck]=true;else delete DONE[c.dataset.ck];store.set(CK_KEY,DONE);
    const y=$('s-trip').scrollTop;renderTrip();$('s-trip').scrollTop=y});
}

// ---- Idées : ce qui n'a pas de lieu précis (à goûter, où dormir…), donc pas sur la carte ----
function renderIdeas(){
  const el=$('ideasBody');
  if(!IDEAS){el.innerHTML='<p class="note">Les idées n’ont pas pu se charger. Vérifie ta connexion.</p>';return}
  const bg=['yellow','sky','sand','coral','lilac'];
  el.innerHTML=IDEAS.map((g,n)=>{const d=g.items.filter(i=>ST[i.id]==='fait').length,key='idee-'+g.id;
    return `<details class="sec" data-sec="${esc(key)}" style="background:var(--${bg[n%5]})"${openSecs.has(key)?' open':''}><summary>${pic(g.photo||g.items[0].photo)}<span class="t"><span>${esc(g.t)}</span><small>${esc(g.k)} · ${g.k==='Itinéraires'?plural(g.items.length,'étape','étapes'):plural(g.items.length,'idée','idées')}${d?' · '+plural(d,'faite','faites'):''}</small></span><span class="chev">${I.chev}</span></summary>
    <div class="in">${/^https:\/\//.test(g.url||'')?`<a class="b" href="${esc(g.url)}" target="_blank" rel="noopener">Voir sur Insta</a>`:''}
    <div class="list">${g.items.map(i=>`<div class="idea${ST[i.id]==='fait'?' done':''}">${pic(i.photo)}<div class="txt"><b>${esc(i.t)}</b><span>${esc(i.w)}</span></div><button class="b fait" type="button" data-idea="${esc(i.id)}" aria-pressed="${ST[i.id]==='fait'}" aria-label="Fait : ${esc(i.t)}">✓</button></div>`).join('')}</div></div></details>`}).join('');
  el.querySelectorAll('details.sec').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)openSecs.add(d.dataset.sec);else openSecs.delete(d.dataset.sec);store.set(OPEN_KEY,[...openSecs])}));
}
const pic = u => /^photos\/[\w-]+\.jpg$/.test(u||'')?`<img src="${u}" alt="" loading="lazy">`:'';
$('ideasBody').onclick=e=>{const b=e.target.closest('[data-idea]');if(!b)return;const k=b.dataset.idea;
  if(ST[k])delete ST[k];else ST[k]='fait';store.set(ST_KEY,ST);renderIdeas()};

// ---- Ajout rapide ----
let draft=null, placing=false;
function parseLL(u){const m=u.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||u.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||u.match(/[?&](?:q|query|ll|center)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if(!m)return null;const ll=[+m[1],+m[2]];return Math.abs(ll[0])<=90&&Math.abs(ll[1])<=180?ll:null}
function guessName(u){const m=u.match(/\/maps\/place\/([^/@?]+)/);if(!m)return '';try{return decodeURIComponent(m[1].replace(/\+/g,' '))}catch(e){return ''}}
function posText(){const el=$('f-pos');el.classList.toggle('ok',!!draft.ll);
  el.textContent=draft.ll?'✓ Position trouvée : '+draft.ll.map(x=>x.toFixed(5)).join(', ')
    :/maps\.app\.goo\.gl|goo\.gl\/maps/.test(draft.url)?'Ce lien court ne contient pas la position. Touche « Placer sur la carte ».'
    :'Pas encore de position. Colle un lien Google Maps ou touche « Placer sur la carte ».'}
function renderCats(){$('f-cats').innerHTML=CATS.map(c=>`<button type="button" data-c="${c.id}" aria-pressed="${draft.cat===c.id}"><span class="dot" style="background:${color(c.id)}"></span>${c.label}</button>`).join('')}
function openAdd(){if(!draft){draft={cat:'manger',ll:null,url:'',name:'',note:''};$('f-url').value=$('f-name').value=$('f-note').value=''}
  renderCats();posText();closePopup();$('s-add').hidden=false;$('s-add').scrollTop=0}
function closeAdd(){draft=null;$('s-add').hidden=true}
function syncDraft(){draft.url=$('f-url').value.trim();draft.name=$('f-name').value;draft.note=$('f-note').value}
$('addBtn').onclick=openAdd;
$('addClose').onclick=closeAdd;
$('f-url').addEventListener('input',()=>{syncDraft();const ll=parseLL(draft.url);if(ll)draft.ll=ll;
  if(!$('f-name').value){const n=guessName(draft.url);if(n){$('f-name').value=n;draft.name=n}}
  if(/instagram\.com|tiktok\.com/.test(draft.url)){draft.cat='reel';renderCats()}
  posText()});
$('f-cats').onclick=e=>{const b=e.target.closest('button');if(!b)return;draft.cat=b.dataset.c;renderCats()};
$('f-place').onclick=()=>{syncDraft();go('map');placing=true;document.body.classList.add('placing');
  $('placebar').hidden=$('cross').hidden=false;if(draft.ll)map.jumpTo({center:[draft.ll[1],draft.ll[0]],zoom:16})};
function endPlacing(silent){placing=false;document.body.classList.remove('placing');$('placebar').hidden=$('cross').hidden=true;if(!silent){$('s-add').hidden=false;posText()}}
$('plCancel').onclick=()=>endPlacing();
$('plOk').onclick=()=>{const c=map.getCenter();draft.ll=[c.lat,c.lng];endPlacing()};
$('f-save').onclick=()=>{syncDraft();if(!draft.ll){toast('Il manque la position du lieu');return}
  const p={id:'u'+Date.now(),cat:draft.cat,sub:[],name:draft.name.trim()||'Nouveau lieu',city:'',lat:draft.ll[0],lng:draft.ll[1],note:draft.note.trim(),url:draft.url,cid:'',src:'Ajouté depuis ce téléphone',local:true};
  PLACES.push(p);reindex();saveLocal();closeAdd();refreshAll();showOnMap(p);toast('Lieu ajouté')};

let tt;
function toast(t){let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.appendChild(el)}
  el.textContent=t;el.hidden=false;clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,2600)}

// ---- Démarrage ----
function reindex(){PLACES.forEach((p,i)=>{p._i=i})}
async function getJSON(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);return r.json()}
let lastLoad=0;
async function start(){
  const [pl,ck,id,sa]=await Promise.allSettled([getJSON('data/places.json'),getJSON('data/checklist.json'),getJSON('data/idees.json'),getJSON('data/saisons.json')]);
  if(pl.status==='fulfilled'){PLACES=pl.value.concat(loadLocal());lastLoad=Date.now()}else{PLACES=loadLocal();toast('Impossible de charger les lieux. Vérifie ta connexion.')}
  if(ck.status==='fulfilled')CHECK=ck.value;
  if(id.status==='fulfilled')IDEAS=id.value;
  if(sa.status==='fulfilled')SEASONS=sa.value;
  ready=true;reindex();renderChips();go(tab);if(window.onReady)window.onReady();
  if(!hasMap)return;
  if(map.isStyleLoaded())setupLayers();else map.on('load',setupLayers);
}
// Recharge les lieux au retour dans l'appli (depuis l'écran d'accueil, il n'y a pas de bouton pour actualiser)
async function refreshData(){getJSON('data/idees.json').then(d=>{IDEAS=d;if(tab==='ideas')renderIdeas()}).catch(()=>{});
  try{const pl=await getJSON('data/places.json');lastLoad=Date.now();
  const before=PLACES.filter(p=>!p.local).length;closePopup();PLACES=pl.concat(PLACES.filter(p=>p.local));reindex();refreshAll();
  const diff=pl.length-before;if(diff>0)toast(diff>1?diff+' nouveaux lieux':'1 nouveau lieu')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastLoad>60000)refreshData()});
start();
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
