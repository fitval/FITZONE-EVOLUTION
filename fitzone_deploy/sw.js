// Service worker de l'app cliente.
// - Pages HTML : réseau d'abord, copie en cache en secours (l'app s'ouvre sans réseau).
// - vendor/ : cache d'abord (fichiers aux versions figées dans leur nom, ils ne changent jamais).
// - Icônes, manifest, librairie du CDN utilisée par client-login.html : réseau d'abord, cache en secours.
// - JAMAIS de cache pour Supabase (base, comptes, fonctions), Google (Drive, Apps Script, images) ni le reste.
// Changer APP_CACHE à chaque version publiée : l'activation purge tous les anciens caches.
const APP_CACHE='fz-app-2026121117';
const VENDOR_CACHE='fz-vendor-v1';
const KEEP=[APP_CACHE,VENDOR_CACHE];

const VENDOR_FILES=[
  'vendor/supabase-js-2.120.0.js',
  'vendor/html5-qrcode-2.3.8.min.js',
  'vendor/zxing-browser-0.1.5.min.js'
];
const APP_FILES=[
  'client.html',
  'client-login.html',
  'manifest.json',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png'
];
// Fichiers statiques d'autres sites que l'on accepte de garder (page de connexion)
const CDN_HOSTS=['cdn.jsdelivr.net','unpkg.com'];

self.addEventListener('install',e=>{
  self.skipWaiting();
  // Pré-remplissage « au mieux » : un fichier qui échoue ne bloque pas l'installation
  e.waitUntil(Promise.all([
    caches.open(VENDOR_CACHE).then(c=>Promise.all(VENDOR_FILES.map(u=>c.match(u).then(hit=>hit||c.add(u)).catch(()=>{})))),
    caches.open(APP_CACHE).then(c=>Promise.all(APP_FILES.map(u=>c.add(new Request(u,{cache:'no-store'})).catch(()=>{}))))
  ]));
});

self.addEventListener('message',e=>{
  if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();
  // Vidage demandé par l'app avant une mise à jour : on garde vendor/ (versions figées)
  if(e.data&&e.data.type==='CLEAR_CACHE'){
    e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==VENDOR_CACHE).map(k=>caches.delete(k)))));
  }
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(
      keys.filter(k=>!KEEP.includes(k)).map(k=>caches.delete(k))
    )).then(()=>self.clients.claim())
  );
});

function networkFirst(req,cacheName,opts){
  return fetch(req,{cache:'no-store'}).then(res=>{
    if(res&&res.ok){
      const clone=res.clone();
      caches.open(cacheName).then(c=>c.put(req,clone)).catch(()=>{});
    }
    return res;
  }).catch(()=>caches.match(req,opts).then(hit=>hit||Promise.reject(new Error('hors ligne'))));
}

function cacheFirst(req,cacheName){
  return caches.match(req,{ignoreSearch:true}).then(hit=>hit||fetch(req).then(res=>{
    if(res&&res.ok){
      const clone=res.clone();
      caches.open(cacheName).then(c=>c.put(req,clone)).catch(()=>{});
    }
    return res;
  }));
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  let url;
  try{url=new URL(req.url);}catch(_){return;}

  // Autre site : seuls les fichiers statiques des CDN sont gardés. Tout le reste
  // (Supabase, fonctions, Google Drive / Apps Script / images, YouTube…) passe sans cache.
  if(url.origin!==self.location.origin){
    if(CDN_HOSTS.includes(url.hostname))e.respondWith(networkFirst(req,APP_CACHE));
    return;
  }

  // Ne jamais mettre version.json en cache : c'est lui qui annonce une nouvelle version
  if(url.pathname.endsWith('/version.json')){
    e.respondWith(fetch(req,{cache:'no-store'}));
    return;
  }

  // Librairies figées : cache d'abord
  if(url.pathname.includes('/vendor/')){
    e.respondWith(cacheFirst(req,VENDOR_CACHE));
    return;
  }

  // Pages HTML : réseau d'abord, copie en secours (en ignorant ?token=… etc.)
  if(req.mode==='navigate'||url.pathname.endsWith('.html')||url.pathname.endsWith('/')){
    e.respondWith(networkFirst(req,APP_CACHE,{ignoreSearch:true}));
    return;
  }

  // Illustrations (img/) : cache d'abord, vidé à chaque version
  if(url.pathname.includes('/img/')){
    e.respondWith(cacheFirst(req,APP_CACHE));
    return;
  }
  // Icônes et manifest : réseau d'abord, cache en secours
  if(url.pathname.includes('/icons/')||url.pathname.endsWith('/manifest.json')){
    e.respondWith(networkFirst(req,APP_CACHE));
    return;
  }
  // Le reste du site : pas d'interception
});

/* ===== NOTIFICATIONS (web push) =====
   Le contenu arrive chiffré ; il est déchiffré par le navigateur avant d'arriver ici.
   { title, body, url, tag, badge } — badge : pastille sur l'icône de l'app (iPhone, Android, ordinateur). */
self.addEventListener('push',e=>{
  let d={};
  try{d=e.data?e.data.json():{};}catch(_){d={body:e.data?e.data.text():''};}
  const titre=d.title||'FITZONE EVOLUTION';
  const opts={
    body:d.body||'',
    tag:d.tag||'fz',
    renotify:true,
    icon:'icons/icon-192.png',
    badge:'icons/icon-192.png',
    data:{url:d.url||'client.html'}
  };
  e.waitUntil((async()=>{
    // L'app est déjà ouverte et visible sur le bon écran : pas de notification en double
    const fen=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const visible=fen.some(c=>c.visibilityState==='visible'&&c.focused&&d.url&&c.url.split('#')[0]===new URL(d.url,self.location).href.split('#')[0]);
    if(d.badge&&self.navigator&&self.navigator.setAppBadge){try{await self.navigator.setAppBadge(1);}catch(_){}}
    fen.forEach(c=>c.postMessage({type:'FZ_PUSH',tag:d.tag||''}));
    // iPhone exige d'afficher une notification à chaque envoi : on n'en saute une que si l'app est au premier plan
    if(visible&&d.tag!=='fz-test')return;
    await self.registration.showNotification(titre,opts);
  })());
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const cible=new URL((e.notification.data&&e.notification.data.url)||'client.html',self.location).href;
  e.waitUntil((async()=>{
    const fen=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const meme=fen.find(c=>c.url.split('#')[0]===cible.split('#')[0]);
    if(meme){
      try{meme.postMessage({type:'FZ_OPEN',url:cible});}catch(_){}
      return meme.focus();
    }
    return self.clients.openWindow(cible);
  })());
});
