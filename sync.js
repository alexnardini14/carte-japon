// Sauvegarde en ligne (Firestore, API REST) et copie dans un fichier.
// Journal local : clé -> [valeur, date]. 's:' statut, 'c:' case cochée, 'p:' lieu ajouté ; valeur null = effacé.
// Entre deux appareils, le changement le plus récent gagne, clé par clé.
const JKEY='pvt-japon-journal', CODE_KEY='pvt-japon-code';
const PROJECT=typeof FIREBASE_PROJECT==='string'?FIREBASE_PROJECT:'';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const S_ = v => typeof v==='string'?v.slice(0,4000):'';
function cleanPlace(p){if(!p||!isFinite(p.lat)||!isFinite(p.lng)||!CATNAME[p.cat]||!/^u\d+$/.test(p.id))return null;
  return {id:p.id,cat:p.cat,sub:[],name:S_(p.name)||'Lieu sans nom',city:S_(p.city),lat:+p.lat,lng:+p.lng,note:S_(p.note),url:S_(p.url),cid:'',src:'Ajouté depuis ce téléphone',local:true}}
function cleanJournal(j){const o={};if(!j||typeof j!=='object')return o;
  for(const [k,e] of Object.entries(j)){if(!Array.isArray(e)||!isFinite(e[1])||!/^[scp]:[\w-]+$/.test(k))continue;
    const v=e[0],t=+e[1];
    if(v===null)o[k]=[null,t];
    else if(k[0]==='s'){if(v==='fait'||v==='envie')o[k]=[v,t]}
    else if(k[0]==='c')o[k]=[true,t];
    else{const p=cleanPlace(v);if(p&&'p:'+p.id===k)o[k]=[p,t]}}
  return o}
let journal=cleanJournal(store.get(JKEY,null)), firstRun=!store.get(JKEY,null);
function current(){const o={};
  for(const k in ST)o['s:'+k]=ST[k];
  for(const k in DONE)if(DONE[k])o['c:'+k]=true;
  (ready?PLACES.filter(p=>p.local):loadLocal()).forEach(p=>{const c=cleanPlace(p);if(c)o['p:'+c.id]=c});
  return o}
// Note dans le journal ce qui a changé sur ce téléphone
function record(){const now=current(),stamp=firstRun?()=>1:k=>Math.max(Date.now(),journal[k]?journal[k][1]+1:0);let ch=false;
  for(const k in now)if(!journal[k]||!same(journal[k][0],now[k])){journal[k]=[now[k],stamp(k)];ch=true}
  for(const k in journal)if(journal[k][0]!==null&&!(k in now)){journal[k]=[null,stamp(k)];ch=true}
  firstRun=false;store.raw(JKEY,journal);return ch}
function merge(a,b){const o={...a};for(const k in b)if(!o[k]||b[k][1]>o[k][1])o[k]=b[k];return o}
const equal=(a,b)=>{const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every(k=>b[k]&&same(a[k],b[k]))};
function apply(j){journal=j;store.raw(JKEY,j);
  for(const k in ST)delete ST[k];for(const k in DONE)delete DONE[k];
  const loc=[];
  for(const k in j){const v=j[k][0],id=k.slice(2);if(v===null)continue;if(k[0]==='s')ST[id]=v;else if(k[0]==='c')DONE[id]=true;else loc.push({...v})}
  store.raw(ST_KEY,ST);store.raw(CK_KEY,DONE);
  PLACES=PLACES.filter(p=>!p.local).concat(loc);reindex();store.raw(LOCAL_KEY,loc);
  const y=$('s-trip').scrollTop;refreshAll();$('s-trip').scrollTop=y}

// ---- En ligne ----
const normCode=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const okCode=s=>/^[a-z0-9]{24}$/.test(s);
let code=store.get(CODE_KEY,''), state='', busy=false, again=false, timer;
if(!okCode(code))code='';
const API=(typeof FIREBASE_URL==='string'?FIREBASE_URL:'https://firestore.googleapis.com')+'/v1/';
const DOCS='projects/'+PROJECT+'/databases/(default)/documents';
async function pull(c){const r=await fetch(API+DOCS+'/sync/'+c,{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error('lecture '+r.status);
  const d=await r.json();return {time:d.updateTime,j:cleanJournal(JSON.parse(d.fields.j.stringValue))}}
// N'écrit que si personne n'a écrit entre-temps (sinon : relire, fusionner, recommencer)
async function push(c,j,time){const write={update:{name:DOCS+'/sync/'+c,fields:{j:{stringValue:JSON.stringify(j)}}},currentDocument:time?{updateTime:time}:{exists:false}};
  const r=await fetch(API+DOCS+':commit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({writes:[write]})});
  if(r.ok)return true;if([400,409,412].includes(r.status))return false;throw new Error('écriture '+r.status)}
async function sync(){if(!PROJECT||!code||!ready)return;if(busy){again=true;return}
  busy=true;setState('Sauvegarde en cours…');
  try{let done=false;
    for(let i=0;i<4&&!done;i++){const rem=await pull(code);record();
      const m=rem?merge(journal,rem.j):journal;
      if(!equal(m,journal))apply(m);
      done=rem&&equal(m,rem.j)?true:await push(code,m,rem&&rem.time)}
    if(!done)throw new Error('conflit');
    setState('Tout est sauvegardé, '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))
  }catch(e){setState(navigator.onLine?'La sauvegarde a échoué. Nouvel essai au prochain changement.':'Hors ligne. Ce sera sauvegardé dès que tu as du réseau.')}
  busy=false;if(again){again=false;later()}}
function later(){clearTimeout(timer);timer=setTimeout(sync,1500)}
function setState(t){state=t;const el=$('syncState');if(el)el.textContent=t}
function newCode(){const a='abcdefghijkmnpqrstuvwxyz23456789',b=crypto.getRandomValues(new Uint8Array(24));return [...b].map(x=>a[x%32]).join('')}
const showCode=c=>c.match(/.{4}/g).join('-');
window.onSaved=()=>{if(record())later()};
window.onReady=()=>{record();sync()};
addEventListener('online',sync);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});

// ---- Bloc « Sauvegarde » de l'onglet Voyage ----
window.syncHTML=()=>`<h2 id="sauvegarde">Sauvegarde</h2><div class="save">
  ${PROJECT?(code?`<p id="syncState" role="status">${esc(state||'Sauvegarde activée')}</p>
    <p>Ton code, à garder dans tes Notes. Il permet de tout retrouver sur un autre téléphone.</p>
    <code>${showCode(code)}</code><div class="acts"><button class="b pri" type="button" data-sy="copy">Copier le code</button></div>`
  :`<p>Garde tes envies, tes « Fait », tes cases cochées et tes lieux ajoutés en ligne.</p>
    <div class="acts"><button class="b pri" type="button" data-sy="on">Activer</button><button class="b" type="button" data-sy="have">J’ai déjà un code</button></div>
    <form id="codeForm" hidden><label for="codeIn">Ton code</label><input id="codeIn" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx-xxxx"><button class="b pri" type="submit">Retrouver mes données</button></form>`)
  :''}
  <p>${PROJECT?'Tu peux aussi garder une copie dans un fichier.':'Garde une copie de tes envies, de tes « Fait », de tes cases cochées et de tes lieux ajoutés.'}</p>
  <div class="acts"><button class="b" type="button" data-sy="export">Faire une copie</button><button class="b" type="button" data-sy="import">Reprendre une copie</button></div>
  <input type="file" id="copyIn" accept=".json,application/json" hidden></div>`;
$('tripBody').addEventListener('click',async e=>{const b=e.target.closest('[data-sy]');if(!b)return;const a=b.dataset.sy;
  if(a==='on'){code=newCode();store.raw(CODE_KEY,code);renderTrip();sync()}
  if(a==='have'){$('codeForm').hidden=false;$('codeIn').focus()}
  if(a==='copy'){try{await navigator.clipboard.writeText(showCode(code));toast('Code copié')}catch(x){toast('Garde le doigt sur le code pour le copier')}}
  if(a==='import')$('copyIn').click();
  if(a==='export'){record();const f=new File([JSON.stringify({app:'carte-japon',journal})],'copie-carte-japon-'+new Date().toLocaleDateString('sv')+'.json',{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]})}catch(x){}return}
    const l=document.createElement('a');l.href=URL.createObjectURL(f);l.download=f.name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),5000)}});
$('tripBody').addEventListener('submit',async e=>{if(e.target.id!=='codeForm')return;e.preventDefault();const c=normCode($('codeIn').value);
  if(!okCode(c)){toast('Ce code n’est pas complet');return}
  try{if(!await pull(c)){toast('Aucune sauvegarde avec ce code');return}}catch(x){toast('Impossible de vérifier le code. Vérifie ta connexion.');return}
  code=c;store.raw(CODE_KEY,c);renderTrip();await sync();toast('Tes données sont de retour')});
$('tripBody').addEventListener('change',async e=>{if(e.target.id!=='copyIn'||!e.target.files[0])return;
  try{const d=JSON.parse(await e.target.files[0].text());if(d.app!=='carte-japon')throw 0;record();apply(merge(journal,cleanJournal(d.journal)));later();toast('Ta copie est reprise')}
  catch(x){toast('Ce fichier n’est pas une copie de la carte')}});
if(ready){window.onReady();if(tab==='trip')renderTrip()}
