/* Radyo Tiyatro — Seslendirme
 * 1) Ahenk Cep (ozguradmin/ahenk-turkish-tts, CC BY 4.0): tarayıcının içinde, internetsiz çalışır.
 *    Model ve WebAssembly motoru ahenk/gomulu/ içinde, tek kopya ve gzip ile sıkıştırılmış olarak durur.
 *    Üretilen her replik IndexedDB'de saklanır: bir hikâye bir kez seslendirilince sonraki dinlemeler anında başlar.
 * 2) Yedek: tarayıcının kendi Türkçe sesi (speechSynthesis). O da yoksa "okuma modu" (alt yazı).
 */
(function () {
  'use strict';

  // ---------- IndexedDB önbellek ----------
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB yok'));
      const r = indexedDB.open('radyo-tiyatro', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('sesler');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    dbP.catch(() => { dbP = null; });
    return dbP;
  }
  async function dbAl(k) {
    try {
      const d = await db();
      return await new Promise((res) => { const q = d.transaction('sesler').objectStore('sesler').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); });
    } catch (e) { return null; }
  }
  async function dbKoy(k, v) {
    try { const d = await db(); await new Promise((res) => { const tx = d.transaction('sesler', 'readwrite'); tx.objectStore('sesler').put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* önbelleksiz devam */ }
  }
  async function dbTemizle() {
    try { const d = await db(); await new Promise((res) => { const tx = d.transaction('sesler', 'readwrite'); tx.objectStore('sesler').clear(); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* */ }
  }
  async function dbSay() {
    try { const d = await db(); return await new Promise((res) => { const q = d.transaction('sesler').objectStore('sesler').count(); q.onsuccess = () => res(q.result); q.onerror = () => res(0); }); } catch (e) { return 0; }
  }

  // Bellekte yalnızca son birkaç replik tutulur (telefonlarda uzun hikâyeler belleği doldurmasın);
  // gerisi IndexedDB'de 16 bit olarak saklanır (CD kalitesi, yarı yer).
  const bellek = new Map();
  const BELLEK_SINIR = 10;
  function bellegeKoy(k, p) {
    bellek.delete(k); bellek.set(k, p);
    while (bellek.size > BELLEK_SINIR) bellek.delete(bellek.keys().next().value);
  }
  function sikistir(s) {
    const n = s.veri.length; const i16 = new Int16Array(n);
    for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, s.veri[i])); i16[i] = v < 0 ? v * 32768 : v * 32767; }
    return { i16, sr: s.sr };
  }
  function ac(k) {
    if (!k) return null;
    if (k.veri) return k; // eski biçim
    const n = k.i16.length; const f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = k.i16[i] / 32768;
    return { veri: f, sr: k.sr };
  }
  const anahtar = (metin, hiz) => `cep1|${hiz.toFixed(2)}|${metin}`;

  // ---------- Ahenk istemcisi ----------
  const A = {
    durum: 'kapali', // kapali | yukleniyor | hazir | hata
    mesaj: '', yuzde: 0, kaynak: null, bilgi: null,
    worker: null, sira: Promise.resolve(), bekleyen: new Map(), id: 0, hazirP: null, dinleyiciler: new Set(),
  };
  function bildir() { A.dinleyiciler.forEach((f) => { try { f(A); } catch (e) { console.error(e); } }); }
  function durumYaz(d, m, y) { A.durum = d; if (m != null) A.mesaj = m; if (y != null) A.yuzde = y; bildir(); }

  const calisabilir = () => typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && typeof Blob !== 'undefined';
  const dosyadanMi = () => location.protocol === 'file:';
  const EK = location.protocol === 'file:' ? '' : '?v6';
  const MOBIL = /iPhone|iPad|iPod|Android|Mobi/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

  // Dosyaya çift tıklanarak açıldığında: Ahenk'in gömülü sürümü (ahenk/gomulu/*.js) <script> ile yüklenir
  function betikYukle(yol) {
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = yol; s.async = true;
      s.onload = () => res(); s.onerror = () => rej(new Error(yol + ' bulunamadı'));
      document.head.appendChild(s);
    });
  }
  function b64Coz(b64) {
    const ikili = atob(b64); const n = ikili.length; const u = new Uint8Array(n);
    for (let i = 0; i < n; i++) u[i] = ikili.charCodeAt(i);
    return u;
  }
  // gzip ile sıkıştırılmış veriyi tarayıcının kendi açıcısıyla açar (internet ve dosya okuma gerekmez)
  async function gzipAc(b64) {
    const u = b64Coz(b64);
    if (typeof DecompressionStream === 'undefined') throw new Error('Bu tarayıcı çok eski (DecompressionStream yok). Chrome, Edge ya da Firefox\'u güncelleyin.');
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  // Ahenk'in modeli ve WebAssembly motoru: ahenk/gomulu/ içinde, tek kopya, sıkıştırılmış
  let veriP = null;
  function gomuluVeri() {
    if (veriP) return veriP;
    veriP = (async () => {
      durumYaz('yukleniyor', 'Ses modeli okunuyor', 10);
      if (!window.AHENK_WASM_B64) await betikYukle('ahenk/gomulu/wasm-veri.js' + EK);
      durumYaz('yukleniyor', 'Ses modeli okunuyor', 35);
      if (!window.AHENK_MODEL_VERI || !window.AHENK_MODEL_VERI.dosyalar) { window.AHENK_MODEL_VERI = null; await betikYukle('ahenk/gomulu/model-veri.js' + EK); }
      durumYaz('yukleniyor', 'Ses modeli açılıyor', 60);
      const veri = window.AHENK_MODEL_VERI;
      const sonuc = { manifest: veri.manifest, buffers: {}, wasm: await gzipAc(window.AHENK_WASM_B64) };
      for (const g of ['text', 'cond', 'step', 'decoder']) sonuc.buffers[g] = await gzipAc(veri.dosyalar[g]);
      window.AHENK_WASM_B64 = null; window.AHENK_MODEL_VERI = null; // büyük metinleri bellekten at
      document.querySelectorAll('script[src*="ahenk/gomulu/"]').forEach((x) => x.remove());
      durumYaz('yukleniyor', 'Ses modeli hazırlanıyor', 85);
      return sonuc;
    })();
    veriP.catch(() => { veriP = null; });
    return veriP;
  }
  // işçiye aktarılır (kopyalanmaz; telefonda bellek az). Veri bir kez kullanılır; yeniden başlatmada yeniden açılır.
  const kopya = (v) => { veriP = null; return v; };
  const aktarilacak = (v) => [v.wasm].concat(Object.values(v.buffers));

  async function gomuluBaslat(res, rej) {
    let v;
    try {
      v = kopya(await gomuluVeri());
      if (!window.AHENK_ISCI_KODU) await betikYukle('ahenk/gomulu/isci-kodu.js');
    } catch (e) { durumYaz('hata', /DecompressionStream/.test(e.message) ? e.message : 'ahenk/gomulu klasörü eksik. Uygulama klasörünü eksiksiz kopyalayın.'); return rej(e); }
    let w;
    try {
      const url = URL.createObjectURL(new Blob([window.AHENK_ISCI_KODU], { type: 'text/javascript' }));
      w = new Worker(url);
    } catch (e) { durumYaz('hata', 'Bu tarayıcı Ahenk\'i dosyadan çalıştıramıyor. "baslat" dosyasıyla açın.'); return rej(e); }
    A.worker = w; A.kaynak = 'uygulama klasörü';
    isciBagla(w, res, rej);
    const buffers = ['text', 'cond', 'step', 'decoder'].map((g) => v.buffers[g]);
    w.postMessage({ type: 'init', manifest: v.manifest, buffers, wasm: v.wasm }, aktarilacak(v));
  }

  async function yerelModelVar() { return true; } // model her zaman uygulamanın içinde

  function isciBagla(w, res, rej) {
    w.onmessage = ({ data }) => {
          if (data.type === 'status') {
            if (data.stage === 'download') durumYaz('yukleniyor', 'Ses modeli yükleniyor', data.total ? Math.round((data.loaded / data.total) * 100) : 0);
            else if (data.stage === 'sessions') durumYaz('yukleniyor', 'Model hazırlanıyor…', 100);
          } else if (data.type === 'ready' || data.type === 'backend') {
            A.bilgi = data.info; try { localStorage.setItem('rt_ahenkIndi', '1'); } catch (e) { /* */ } durumYaz('hazir', 'Ahenk hazır', 100); res(true);
          } else if (data.type === 'audio') {
            const b = A.bekleyen.get(data.id); A.bekleyen.delete(data.id);
            if (b) b.res({ veri: data.audio, sr: data.sampleRate });
          } else if (data.type === 'error') {
            if (data.id != null) { const b = A.bekleyen.get(data.id); A.bekleyen.delete(data.id); if (b) b.rej(new Error(data.message)); }
            else {
              const ag = data.kind === 'network';
              durumYaz('hata', 'Ahenk açılamadı: ' + data.message);
              rej(new Error(data.message));
            }
          }
        };
    w.onerror = (e) => { durumYaz('hata', 'Ahenk başlatılamadı: ' + (e.message || 'işçi')); rej(e); };
  }
  // kaynak: 'otomatik' | 'yerel' | 'internet'
  function ahenkBaslat(kaynak) {
    if (A.hazirP && A.durum !== 'hata') return A.hazirP;
    if (A.worker) { try { A.worker.terminate(); } catch (e) { /* */ } A.worker = null; }
    A.hazirP = (async () => {
      if (!calisabilir()) { durumYaz('hata', 'Bu tarayıcı Ahenk\'i çalıştıramıyor. Chrome, Edge ya da Firefox\'un güncel sürümünü kullanın.'); throw new Error('destek yok'); }
      if (dosyadanMi()) return new Promise((res, rej) => gomuluBaslat(res, rej));
      let v;
      try { v = await gomuluVeri(); } catch (e) { durumYaz('hata', /DecompressionStream/.test(e.message) ? e.message : 'ahenk/gomulu klasörü eksik. Uygulama klasörünü eksiksiz kopyalayın.'); throw e; }
      A.kaynak = 'uygulama klasörü';
      const ua = navigator.userAgent;
      const ios = /iPhone|iPad|iPod/.test(ua); const mobile = ios || /Android|Mobi/i.test(ua);
      const ac2 = (maxThreads) => new Promise((res, rej) => {
        let w;
        try { w = new Worker(new URL('ahenk/js/worker.js', document.baseURI), { type: 'module' }); } catch (e) { durumYaz('hata', 'Bu tarayıcı Ahenk\'i çalıştıramıyor.'); return rej(e); }
        A.worker = w;
        isciBagla(w, res, rej);
        const g = kopya(v);
        w.postMessage({ type: 'init', gomulu: g, pyBase: new URL('ahenk/py/', document.baseURI).href, variant: 'f16', ep: 'wasm', device: { ios, mobile, webkit: ios }, maxThreads, front: 'js' }, aktarilacak(g));
      });
      try { return await ac2(MOBIL ? 2 : 0); } catch (e) {
        // çok çekirdekli açılış başarısız olduysa tek çekirdekle bir kez daha dene
        if (A.worker) { try { A.worker.terminate(); } catch (x) { /* */ } }
        if (!self.crossOriginIsolated) throw e;
        durumYaz('yukleniyor', 'Tek çekirdekle yeniden deneniyor', 90);
        v = await gomuluVeri();
        return ac2(1);
      }
    })();
    A.hazirP.catch(() => {});
    return A.hazirP;
  }

  // Bir replik çok uzun sürerse (yavaş ya da takılan cihaz) sonsuza dek beklenmez: hata verilir, oyun devam eder.
  function ahenkSoyle(metin, hiz) {
    const id = ++A.id;
    return new Promise((res, rej) => {
      const sinir = (40 + metin.length * 0.4) * 1000;
      const zaman = setTimeout(() => { A.bekleyen.delete(id); A.yavas = (A.yavas || 0) + 1; rej(new Error('Ahenk bu repliği zamanında hazırlayamadı')); }, sinir);
      A.bekleyen.set(id, { res: (v) => { clearTimeout(zaman); res(v); }, rej: (e) => { clearTimeout(zaman); rej(e); } });
      A.worker.postMessage({ type: 'say', id, text: metin, style: 'neutral', steps: 16, speed: hiz, seed: 0 });
    });
  }

  // metni seslendirir (önbellekten ya da Ahenk ile). Dönüş: {veri: Float32Array, sr}
  function uret(metin, hiz) {
    hiz = Math.max(0.6, Math.min(1.6, hiz || 1));
    const k = anahtar(metin, hiz);
    if (bellek.has(k)) { const p0 = bellek.get(k); bellegeKoy(k, p0); return p0; }
    const p = (async () => {
      const kayit = ac(await dbAl(k));
      if (kayit) return kayit;
      await ahenkBaslat();
      // istekler sırayla: model tek iş parçasında üretir
      const sonuc = await (A.sira = A.sira.then(() => ahenkSoyle(metin, hiz), () => ahenkSoyle(metin, hiz)));
      dbKoy(k, sikistir(sonuc));
      return sonuc;
    })();
    bellegeKoy(k, p);
    p.catch(() => bellek.delete(k));
    return p;
  }
  async function hazirMi(metin, hiz) {
    hiz = Math.max(0.6, Math.min(1.6, hiz || 1));
    const k = anahtar(metin, hiz);
    if (bellek.has(k)) return true;
    return !!(await dbAl(k));
  }

  // ---------- tarayıcı sesi ----------
  let trSesler = [];
  function sesleriOku() {
    if (!window.speechSynthesis) return;
    trSesler = speechSynthesis.getVoices().filter((v) => /^tr/i.test(v.lang));
  }
  if (window.speechSynthesis) { sesleriOku(); speechSynthesis.onvoiceschanged = sesleriOku; }

  function tarayiciKonus(metin, { perde = 1, tempo = 1, sesNo = 0, ses = 1 } = {}) {
    let bitir; const p = new Promise((r) => { bitir = r; });
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = 'tr-TR';
    if (trSesler.length) u.voice = trSesler[sesNo % trSesler.length];
    u.pitch = Math.max(0.1, Math.min(2, 1 + (perde - 1) * 2.2));
    u.rate = Math.max(0.5, Math.min(1.6, tempo));
    u.volume = Math.max(0, Math.min(1, ses));
    u.onend = () => bitir(true); u.onerror = () => bitir(false);
    speechSynthesis.speak(u);
    // bazı tarayıcılar onend göndermeyi unutur: tahmini süreden sonra yine de devam et
    const tahmini = (metin.length * 0.075) / u.rate + 3;
    const zaman = setTimeout(() => bitir(false), tahmini * 1000 * 2.5);
    p.then(() => clearTimeout(zaman));
    return p;
  }

  window.Seslendirme = {
    A, MOBIL, ahenkBaslat, uret, hazirMi, calisabilir, yerelModelVar, dosyadanMi,
    dinle(f) { A.dinleyiciler.add(f); return () => A.dinleyiciler.delete(f); },
    tarayiciVar: () => !!window.speechSynthesis && trSesler.length > 0,
    tarayiciSesleri: () => trSesler.slice(),
    tarayiciKonus,
    onbellekTemizle: async () => { bellek.clear(); await dbTemizle(); },
    onbellekSay: dbSay,
  };
})();
