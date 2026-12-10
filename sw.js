/* Radyo Tiyatro — hizmet çalışanı
 * 1) Uygulamayı telefona/tablete kaydeder: bir kez açıldıktan sonra internetsiz çalışır.
 * 2) Sayfaya COOP/COEP başlıklarını ekler: Ahenk Cep GitHub Pages'te de çok çekirdekli (hızlı) çalışır.
 * Ahenk model dosyalarını Ahenk'in kendisi ayrıca tarayıcı önbelleğine yazar.
 * Uygulamayı güncellediğinizde SURUM değerini artırın.
 */
const SURUM = 'radyo-tiyatro-v5';
const DOSYALAR = [
 "./",
 "index.html",
 "manifest.webmanifest",
 "ikon/ikon-192.png",
 "ikon/ikon-512.png",
 "css/style.css",
 "css/fonts/nunito-latin-400-normal.woff2",
 "css/fonts/nunito-latin-700-normal.woff2",
 "css/fonts/nunito-latin-800-normal.woff2",
 "css/fonts/nunito-latin-900-normal.woff2",
 "css/fonts/nunito-latin-ext-400-normal.woff2",
 "css/fonts/nunito-latin-ext-700-normal.woff2",
 "css/fonts/nunito-latin-ext-800-normal.woff2",
 "css/fonts/nunito-latin-ext-900-normal.woff2",
 "css/fonts/pacifico-latin-400-normal.woff2",
 "css/fonts/pacifico-latin-ext-400-normal.woff2",
 "js/app.js",
 "js/disa.js",
 "js/hikayeler.js",
 "js/hikayeler2.js",
 "js/kapaklar.js",
 "js/otoses.js",
 "js/oynatici.js",
 "js/seslendirme.js",
 "js/sesmotoru.js",
 "ahenk/js/backend.js",
 "ahenk/js/config.js",
 "ahenk/js/engine.js",
 "ahenk/js/front-native.js",
 "ahenk/js/front.js",
 "ahenk/js/randn.js",
 "ahenk/js/worker.js",
 "ahenk/js/trnorm/case_tables.js",
 "ahenk/js/trnorm/casing.js",
 "ahenk/js/trnorm/index.js",
 "ahenk/js/trnorm/itn.js",
 "ahenk/js/trnorm/lexicon.js",
 "ahenk/js/trnorm/normalizer.js",
 "ahenk/js/trnorm/numbers.js",
 "ahenk/js/trnorm/py.js",
 "ahenk/js/trnorm/unassigned.js",
 "ahenk/ort/ort-wasm-simd-threaded.mjs",
 "ahenk/ort/ort.wasm.min.mjs",
 "ahenk/gomulu/model-veri.js",
 "ahenk/gomulu/wasm-veri.js",
 "sesler/efektler/liste.js"
];
const AGIR = /\/(ahenk\/ort|ahenk\/gomulu|css\/fonts)\//; // büyük ve değişmeyen dosyalar: önce önbellek

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => Promise.all(DOSYALAR.map((f) => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('radyo-tiyatro-') && x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

function basliklarla(r) {
  if (!r || r.status === 0 || r.type === 'opaque') return r;
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

self.addEventListener('fetch', (e) => {
  const istek = e.request;
  if (istek.method !== 'GET') return;
  const url = new URL(istek.url);
  if (url.origin !== location.origin) return; // Hugging Face vb.: dokunma
  e.respondWith((async () => {
    const c = await caches.open(SURUM);
    if (AGIR.test(url.pathname)) {
      const v = await c.match(istek, { ignoreSearch: true });
      if (v) return basliklarla(v);
    }
    try {
      const r = await fetch(istek);
      if (r.ok && r.type === 'basic') c.put(istek, r.clone()).catch(() => {});
      return basliklarla(r);
    } catch (err) {
      const v = await c.match(istek, { ignoreSearch: true }) || (istek.mode === 'navigate' ? await c.match('index.html') : null);
      if (v) return basliklarla(v);
      throw err;
    }
  })());
});
