// Spotane — Service Worker
// Bump CACHE_VERSION à chaque release pour invalider l'ancien cache.
const CACHE_VERSION = 'spotane-v613-2026-12-07';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './favicon-32.png',
  './favicon-48.png',
  './apple-touch-icon.png',
  /* 📦 v519 (11/10/2026) — vendor/ PRÉCACHÉ : React, Leaflet, polices (copié tel quel par build.js §9bis).
     Depuis le 10/10 l'app charge React/Leaflet/Inter depuis ./vendor/ (même origine) et plus depuis les CDN :
     CDN_PREFIXES ne les voit donc plus passer. Le handler `fetch` les met bien en cache (cacheFirst, même origine,
     non-HTML) — mais seulement à partir de la 2e visite, quand la page est contrôlée. Mesuré en headless : 1re visite,
     réseau coupé, rechargement → index.html et app.js sortent du cache, `vendor/react.production.min.js` non → page
     blanche. 13 fichiers, ≈ 400 Ko, dont les 3 polices (fonts.css les référence en `fonts/fX.woff2`) et les 5 images
     de Leaflet (leaflet.css les référence en `images/`). Chemins relatifs comme le reste de la liste. */
  './vendor/react.production.min.js',
  './vendor/react-dom.production.min.js',
  './vendor/leaflet.js',
  './vendor/leaflet.css',
  './vendor/fonts.css',
  './vendor/fonts/f1.woff2',
  './vendor/fonts/f2.woff2',
  './vendor/fonts/f3.woff2',
  './vendor/fonts/f4.woff2',   /* 🎨 DA4 (07/11) : Bebas Neue (latin, 8,6 Ko, SIL OFL) — le titre de la fiche et ses 3 boutons, hors ligne compris */
  './vendor/fonts/f5.woff2',   /* 🧭 R16 (08/11) : Big Shoulders Display 700 (latin, 14 Ko, SIL OFL) — les mots-filtres d'Explorer (6f G, Vincent) */
  './vendor/fonts/f6.woff2',   /* 🌌 R32 (12/11) : Kalam 700 (latin, 13 Ko, SIL OFL) — la voix et le nom de Livia, hors ligne compris */
  './vendor/fonts/f7.woff2',   /* 🌌 R32 (12/11) : Kalam 700 (latin-ext, 6 Ko) */
  './livia/pin.webp',          /* 🌌 R32 (12/11) : le pin de Livia retravaillé (trait fin, anneau 6 px), 200 px @1x */
  './livia/pin@2x.webp',       /* 🌌 R32 (12/11) : idem @2x (400 px) */
  './livia/b6-casquette.webp',     /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-casquette@2x.webp',  /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bob.webp',           /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bob@2x.webp',        /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-beret.webp',         /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-beret@2x.webp',      /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bonnet.webp',        /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bonnet@2x.webp',     /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-chapeau.webp',       /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-chapeau@2x.webp',    /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bandana.webp',       /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './livia/b6-bandana@2x.webp',    /* 🌌 R32 · A2 (12/11) : Livia simple, les 6 pins de base détourés (scripts/livia-detourer.py) */
  './vendor/images/layers.png',
  './vendor/images/layers-2x.png',
  './vendor/images/marker-icon.png',
  './vendor/images/marker-icon-2x.png',
  './vendor/images/marker-shadow.png',
  // ⚠️ v333 : les 5 captures de la visite guidée (tour/*.webp, 582 Ko) ont été RETIRÉES du précache.
  // Elles étaient téléchargées à l'installation pour un écran joué UNE SEULE FOIS, juste après
  // l'onboarding — donc quasi toujours en ligne. Le handler `fetch` ci-dessous les met déjà en cache
  // au premier affichage (même origine, non-HTML → cacheFirst sur STATIC_CACHE), et elles y restent.
  // Gain mesuré : 777 → 195 Ko à l'install (et 427 Ko du temps des JPG), sans toucher au piqué.
  // Ne les remettre ici que si la visite guidée doit marcher hors ligne AVANT d'avoir été vue une fois.
];

const CDN_PREFIXES = [
  'https://cdnjs.cloudflare.com/ajax/libs/react/',
  'https://cdnjs.cloudflare.com/ajax/libs/react-dom/',
  'https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/',
  'https://unpkg.com/leaflet@',
  'https://unpkg.com/leaflet.markercluster@',
  'https://fonts.googleapis.com/',
  'https://fonts.gstatic.com/',
];

const PHOTO_PREFIXES = [
  'https://images.unsplash.com/',
  'https://places.googleapis.com/v1/places/',
];

/* 📷 v351 — LES PHOTOS DU CATALOGUE SURVIVENT AU MODE AVION (chantier 9, nombre choisi par Vincent).
   ───────────────────────────────────────────────────────────────────────────────────────────────
   CAUSE EXACTE du « aucun spot ne s'affiche » signale le 29/07 : PHOTO_PREFIXES ne listait
   qu'Unsplash et Google. Les photos du Storage Supabase — c'est-a-dire la quasi-totalite du
   catalogue — n'etaient JAMAIS mises en cache. Hors reseau, chaque carte perdait son image, et une
   carte sans image se lit comme « il n'y a rien ».

   Cache DEDIE et PLAFONNE a PHOTOS_MAX (50, choix de Vincent le 30/07 : ~8 Mo sur le telephone).
   Pourquoi un cache separe du RUNTIME et pas un simple ajout a PHOTO_PREFIXES :
    · le cache runtime n'a AUCUN plafond — y verser des photos ferait grossir l'app sans limite ;
    · il est efface a chaque changement de version du SW (son nom contient CACHE_VERSION), donc les
      photos seraient reperdues a chaque livraison. Celui-ci porte un nom STABLE : il traverse les
      mises a jour, et c'est tout l'interet — les photos deja vues restent la apres un deploiement.
   Strategie « cache d'abord » : une URL de photo est immuable (le nom de fichier change quand la
   photo change), donc rien a revalider — et ca evite de re-payer une transformation d'image, quota
   deja saturé sur ce projet (2 567 pour 100 inclus, mesure du 30/07).
   Eviction : les plus ANCIENNEMENT ajoutees d'abord (cache.keys() rend l'ordre d'insertion). */
/* 📷 28/10 (C05, chasse L1) — v1 → v2 : la v1 contient des photos EN ÉCHEC mises en cache comme si elles étaient
   bonnes (réponse opaque d'une 400 Storage, voir photoCacheFirst). On ne peut pas les distinguer des bonnes :
   une réponse opaque ne dit pas son statut. Changer le nom suffit à les purger : le ménage d'`activate` supprime
   tout cache qui n'est ni de la version courante ni PHOTOS_CACHE. Coût : les ≤ 50 vignettes déjà vues se
   re-téléchargent une fois (≈ 5 Ko chacune, `_200.webp`, aucune transformation d'image). */
const PHOTOS_CACHE = 'spotane-photos-v2';   // nom STABLE, volontairement sans CACHE_VERSION
/* 📉 BP3 (30/11, chantier bande passante — offre gratuite Supabase = 5 Go de sortie par mois) — 50 → 300.
   Mesuré le 29/11 (prod v595, _explorations/poids-supabase-2026-11-29/) : une session affiche ≈ 116 photos DIFFÉRENTES
   (≈ 15 Ko chacune, `_200.webp`), donc 66 d'entre elles sortaient du cache dès le premier jour, et le lendemain ≈ 889 Ko
   repartaient du réseau Supabase. 300 photos = 7,1 Mo MESURÉS sur le téléphone simulé après une session qui ouvre des
   fiches (les `_800.webp` des galeries pèsent 60-130 Ko) : DANS l'enveloppe de ≈ 8 Mo choisie par Vincent le 30/07 pour
   50 photos (elles pesaient alors ≈ 160 Ko pièce). Ne pas monter plus haut sans son avis. Même nom de cache (`spotane-photos-v2`) :
   les photos déjà gardées par les installés restent, rien n'est re-téléchargé. */
const PHOTOS_MAX = 300;
const PHOTO_STORAGE_MARKERS = ['/storage/v1/object/public/', '/storage/v1/render/image/public/'];
const isSpotPhoto = (url) => PHOTO_STORAGE_MARKERS.some((m) => url.includes(m));
/* 🧭 chantier 4 (17/10 soir, mesuré en headless) — le gazetier C1 (Storage public `gazetier/`, ≈ 700 Ko) porte le même
   marqueur `/storage/v1/object/public/` qu'une photo : il entrait dans le cache photos (cache-first, JAMAIS revalidé,
   plafonné à 50) et prenait la place d'une photo. Conséquence réelle : un gazetier régénéré n'aurait jamais été rechargé
   sur un téléphone installé, même après les 7 jours de TTL de l'app. L'app gère son propre cache (`myplace-gazetier-v1`,
   voir gazetierCharger dans index.html) : le SW laisse passer au réseau. À l'activation, on retire aussi l'entrée déjà
   présente chez les installés (sonde avant/après : sonde-sw.mjs du chantier 4). */
const GAZETIER_MARKER = '/storage/v1/object/public/gazetier/';
const isGazetier = (url) => url.includes(GAZETIER_MARKER);
async function purgeGazetierDesPhotos() {
  try {
    const cache = await caches.open(PHOTOS_CACHE);
    for (const k of await cache.keys()) if (isGazetier(k.url)) await cache.delete(k);
  } catch (e) { /* best-effort */ }
}

const photosVues = new Set();   // BP3 : photos déjà remises en fin de liste pendant cette vie du SW
/* 📸 PHL (07/12, test iPhone v610 : photos « au moins 5 secondes ») — trois freins retirés, sans changer ce qui est gardé ni combien :
   1. la photo est RENDUE à l'écran dès que le réseau répond ; son rangement en cache se fait à côté (avant : on attendait la fin de
      l'écriture, donc le téléchargement complet + le disque, avant de donner le moindre octet à l'<img>) ;
   2. le ménage (liste des 300 clés) ne tourne plus à CHAQUE photo neuve mais une fois, 3 s après la dernière (≈ 80 photos neuves à
      l'ouverture = 80 listages concurrents du cache, lents sur iPhone) ;
   3. la requête refaite ici en `cors` perdait la priorité demandée par la page (fetchpriority de la 1re photo d'une fiche) : la grande
      photo qu'on vient de toucher (`_600.webp` : fiche et tap d'Explorer) repasse devant, les photos de villes transformées à la volée derrière. */
let menagePhotosT = null;
function planifierMenagePhotos() {
  if (menagePhotosT) return;
  menagePhotosT = setTimeout(async () => { menagePhotosT = null; try { await trimPhotos(await caches.open(PHOTOS_CACHE)); } catch (e) { /* best-effort */ } }, 3000);
}
const prioPhoto = (url) => (/_600\.webp(\?|$)/.test(url) ? 'high' : url.includes('/storage/v1/render/image/') ? 'low' : 'auto');
async function photoCacheFirst(req, event) {
  const cache = await caches.open(PHOTOS_CACHE);
  const hit = await cache.match(req);
  if (hit) {
    /* 📉 BP3 (30/11) — éviction « la moins récemment VUE » au lieu de « la plus anciennement ajoutée ». Mesuré en headless :
       une session qui parcourt Explorer, Mes spots et 10 fiches voit ≈ 270 photos NOUVELLES ; en simple file d'attente, elles
       poussaient dehors les photos de l'Accueil, revues à CHAQUE ouverture, qui repartaient du réseau le lendemain.
       `put` sur une clé existante la retire puis la remet en FIN de liste (spec Cache API) : c'est ce qui la protège du ménage
       de trimPhotos. Une fois par photo et par vie du SW (Set en mémoire), sans attendre : jamais au prix de l'affichage. */
    if (!photosVues.has(req.url)) { photosVues.add(req.url); cache.put(req, hit.clone()).catch(() => {}); }
    return hit;
  }
  /* 📷 28/10 (C05, chasse L1, mesuré en headless : _explorations/c05-explorer-2026-10-28/chasse/sw-404-mesure.json).
     AVANT : `fetch(req)` d'un <img> part en `no-cors` → réponse OPAQUE (status 0), qu'on mettait en cache faute de
     pouvoir lire son statut. Storage répond 400 à un objet absent (variante `_200.webp` pas encore générée…) :
     cette 400 opaque entrait dans le cache, puis était RESSERVIE en échec à chaque passage, sans jamais revalider.
     MAINTENANT : on redemande la même URL en `cors` (Storage public envoie `Access-Control-Allow-Origin: *`, vérifié
     le 28/10 sur une 200 ET sur une 400). La réponse est lisible : on ne garde que `status === 200`. Tout le reste
     (400, 404, 206…) est rendu à l'<img> sans être mis en cache → le filet `imgFallbackVariante` du front prend le relais,
     et la photo sera redemandée au prochain affichage.
     Repli : si la requête cors échoue (réseau coupé, ou CORS retiré un jour côté Storage), on retente l'ancienne requête
     no-cors pour AFFICHER l'image, mais sans la mettre en cache (on ne peut plus savoir si elle est bonne). */
  let fresh;
  try {
    const accept = req.headers.get('Accept');
    fresh = await fetch(req.url, { mode: 'cors', credentials: 'omit', headers: accept ? { Accept: accept } : {}, priority: prioPhoto(req.url) });
  } catch (e) {
    // Hors réseau et pas en cache : cette seconde tentative échoue aussi et l'erreur passe, comme avant.
    // Le front a son repli (fond de catégorie depuis la v347), il n'affichera pas un bloc blanc.
    return fetch(req);
  }
  if (fresh && fresh.status === 200 && fresh.type !== 'opaque') {
    const rangement = cache.put(req, fresh.clone()).then(planifierMenagePhotos).catch(() => {});   // à côté : jamais au prix de l'affichage
    try { if (event) event.waitUntil(rangement); } catch (e) { /* événement déjà clos : le rangement continue quand même */ }
  }
  return fresh;
}

async function trimPhotos(cache) {
  try {
    const cles = await cache.keys();
    const trop = cles.length - PHOTOS_MAX;
    for (let i = 0; i < trop; i++) await cache.delete(cles[i]);
  } catch (e) { /* menage best-effort : jamais au prix d'une image non affichee */ }
}

const TILE_PREFIXES = [
  'https://basemaps.cartocdn.com/',
  'https://a.basemaps.cartocdn.com/',
  'https://b.basemaps.cartocdn.com/',
  'https://c.basemaps.cartocdn.com/',
  'https://d.basemaps.cartocdn.com/',
];

const NEVER_CACHE_PREFIXES = [
  'https://photon.komoot.io/',
  'https://nominatim.openstreetmap.org/',
  'https://overpass-api.de/',
  'https://api.allorigins.win/',
  'https://places.googleapis.com/v1/places:searchText',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      const c = await caches.open(STATIC_CACHE);
      /* v519 : un fichier par un fichier, et pas `addAll` — `addAll` est ATOMIQUE : un seul 404 (une icône renommée,
         un fichier de vendor/ absent de deploy/) vidait TOUT le précache, et le try/catch ci-dessous le cachait. Ici,
         ce qui manque manque, le reste est en cache ; même sémantique qu'`addAll` pour chaque entrée (réponse non-ok = refusée). */
      await Promise.all(STATIC_ASSETS.map((u) => c.add(u).catch(() => {})));
      // 📴 Renfort offline (№7) : précache app.js (URL hashée extraite de index.html) → le shell est
      // garanti hors-ligne DÈS l'install, sans attendre une 2e visite. Best-effort, jamais bloquant.
      try {
        const html = await (await fetch('./index.html', { cache: 'reload' })).text();
        const m = html.match(/src="(app\.js\?v=[^"]+)"/);
        if (m) { const r = await fetch(m[1]); if (r && r.ok) await c.put(m[1], r.clone()); }
      } catch (e) {}
    } catch (e) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        /* 📷 v351 — le cache des photos est EPARGNE. Sans cette exception, le menage
           d'activation le supprimait a chaque livraison (son nom ne commence pas par
           CACHE_VERSION) et les photos deja vues etaient reperdues a chaque version — le nom
           stable n'aurait servi a rien. C'est son plafond de 50 qui borne sa taille, pas la
           purge de version. */
        keys.filter((k) => !k.startsWith(CACHE_VERSION) && k !== PHOTOS_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(purgeGazetierDesPhotos).then(() => self.clients.claim())
  );
});

function startsWithAny(url, prefixes) {
  return prefixes.some((p) => url.startsWith(p));
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = req.url;

  if (startsWithAny(url, NEVER_CACHE_PREFIXES)) return;
  if (isGazetier(url)) return;   // 🧭 chantier 4 : réseau, l'app a son propre cache

  if (startsWithAny(url, CDN_PREFIXES)) {
    event.respondWith(cacheFirst(req, RUNTIME_CACHE));
    return;
  }

  // 📷 Photos du catalogue : cache dedie, plafonne, qui SURVIT aux mises a jour du SW.
  if (isSpotPhoto(url)) {
    event.respondWith(photoCacheFirst(req, event));
    return;
  }

  if (startsWithAny(url, PHOTO_PREFIXES) || startsWithAny(url, TILE_PREFIXES)) {
    event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
    return;
  }

  const sameOrigin = new URL(url).origin === self.location.origin;
  if (sameOrigin) {
    // HTML (navigation / index.html / racine) : network-first pour que les MAJ
    // s'affichent dès le rechargement quand on est en ligne. Fallback cache offline.
    const isHtml = req.mode === 'navigate' || url.endsWith('/') || url.endsWith('/index.html');
    if (isHtml) {
      event.respondWith(networkFirst(req, STATIC_CACHE));
    } else {
      event.respondWith(cacheFirst(req, STATIC_CACHE));
    }
  }
});

async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (e) {
    const cached = await cache.match(req);
    return cached || (await cache.match('./index.html')) || Response.error();
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  if (cached) return cached;
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  } catch (e) {
    return cached || Response.error();
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await network) || Response.error();
}

// ── 🔔 Push (socle pré-codé v10.31 — inerte tant que rien ne s'abonne, cf _explorations/plan-notifications.md) ──
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  const title = data.title || 'Spot 105';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    data: { url: data.url || './' },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
