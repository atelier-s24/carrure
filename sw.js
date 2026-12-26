// L'appli s'ouvre depuis le téléphone, même sans réseau. Change le numéro à CHAQUE mise à jour : tous les fichiers sont alors repris d'un coup.
const V = "carrure-2", F = ["./","index.html","style.css","titre.woff2","texte.woff2","exos.js","textes.js","recettes.js","moteur.js","progres.js","corps.js","sante.js","graph.js","appli.js","manifest.json","rappels.ics","icone-180.png","icone-192.png","icone-512.png"];
const OUTIL = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models)\//;
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, {cache:"reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => /^carrure-\d/.test(k) && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = e.request.url; if (e.request.method !== "GET") return;
  // Outil de mesure sur photo : téléchargé une fois, puis gardé
  if (OUTIL.test(u)) return e.respondWith(caches.open("carrure-outil").then(async c => { const m = await c.match(u); if (m) return m; const r = await fetch(u, {mode:"cors", credentials:"omit"}); if (r.ok) c.put(u, r.clone()).catch(() => {}); return r; }));
  if (new URL(u).origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request, {ignoreSearch:true})).then(m => m || fetch(e.request).catch(() => caches.match("index.html"))));
});
