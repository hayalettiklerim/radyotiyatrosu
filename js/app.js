/* Radyo Tiyatro — arayüz */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const RT = window.RadyoTiyatro, SM = window.SesMotoru, S = window.Seslendirme;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const oku = (k, v) => { try { const x = localStorage.getItem('rt_' + k); return x == null ? v : JSON.parse(x); } catch (e) { return v; } };
  const yaz = (k, v) => { try { localStorage.setItem('rt_' + k, JSON.stringify(v)); } catch (e) { /* depolama kapalı */ } };
  const sure = (sn) => { sn = Math.max(0, Math.round(sn || 0)); return String(Math.floor(sn / 60)).padStart(2, '0') + ':' + String(sn % 60).padStart(2, '0'); };
  const sadeAd = (s) => String(s).toLocaleLowerCase('tr').replace(/[çğıöşüâî]/g, (h) => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i' }[h])).replace(/[^a-z0-9]+/g, '');

  const KATEGORILER = [
    { ad: 'Komedi', ikon: '😆' }, { ad: 'Dram', ikon: '😢' }, { ad: 'Macera', ikon: '🧭' }, { ad: 'Bilim Kurgu', ikon: '🪐' },
    { ad: 'Çocuk Oyunları', ikon: '🧒' }, { ad: 'Tarihi Oyunlar', ikon: '🏰' }, { ad: 'Masallar', ikon: '📖' },
  ];
  const katEsle = (k) => { const s = sadeAd(k); return KATEGORILER.find((x) => { const y = sadeAd(x.ad); return y === s || y.startsWith(s) || s.startsWith(y.slice(0, 5)); }); };

  // ---------- durum ----------
  const oyn = new RT.Oynatici();
  const oniz = new RT.Oynatici(); // stüdyodaki önizlemeler için ayrı oynatıcı
  const ayar = Object.assign({ motor: 'otomatik', hiz: 1, efektSes: 0.9, ortamSes: 0.6, muzikSes: 0.45, konusmaSes: 1, kisma: 0.35, ana: 0.85, altyazi: true, ahenkOto: true, hafif: S.MOBIL }, oku('ayar', {}));
  SM.yogunluk = ayar.hafif ? 0.5 : 1;
  Object.assign(oyn.ayar, ayar); Object.assign(oniz.ayar, ayar);
  let hikayeler = []; // {id, metin, h, kendi}
  let liste = oku('liste', null);
  let favoriler = new Set(oku('favoriler', []));
  let secili = null; let sayfa = 'ana'; let kategori = null;
  let tekrarla = oku('tekrarla', false), karistir = oku('karistir', false);

  function hikayeleriYukle() {
    const kendi = oku('kendi', []);
    hikayeler = window.HAZIR_HIKAYELER.map((x) => ({ id: x.id, metin: x.metin, kendi: false }))
      .concat(kendi.map((x) => ({ id: x.id, metin: x.metin, kendi: true })));
    hikayeler.forEach((x) => { x.h = RT.cozumle(x.metin); x.sure = RT.toplamSure(x.h, ayar.hiz); });
    const idler = new Set(hikayeler.map((x) => x.id));
    if (!liste) liste = hikayeler.filter((x) => !x.kendi).map((x) => x.id);
    // uygulama güncellenince eklenen yeni hazır oyunlar listeye kendiliğinden girsin
    const gorulen = new Set(oku('gorulen', []));
    hikayeler.filter((x) => !x.kendi && !gorulen.has(x.id)).forEach((x) => { if (!liste.includes(x.id)) liste.push(x.id); gorulen.add(x.id); });
    yaz('gorulen', [...gorulen]);
    liste = liste.filter((id) => idler.has(id));
  }
  const bul = (id) => hikayeler.find((x) => x.id === id);

  // ---------- küçük yardımcılar ----------
  let tostZaman;
  function tost(m, ms) {
    const t = $('tost'); t.textContent = m; t.classList.remove('gizli'); t.style.opacity = 1;
    clearTimeout(tostZaman); tostZaman = setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.classList.add('gizli'), 300); }, ms || 3200);
  }
  function pencere(html, kapaninca) {
    const k = $('pencereKap');
    k.innerHTML = `<div class="perde"><div class="panel pencere">${html}</div></div>`;
    const perde = k.firstChild;
    const kapat = () => { k.innerHTML = ''; if (kapaninca) kapaninca(); };
    perde.addEventListener('click', (e) => { if (e.target === perde || e.target.closest('[data-kapat]')) kapat(); });
    return { kok: perde, kapat };
  }

  // ---------- kategoriler ----------
  function kategorileriCiz() {
    $('katListe').innerHTML = KATEGORILER.map((k) => {
      const n = hikayeler.filter((x) => x.h.meta.kategoriler.some((c) => katEsle(c) === k)).length;
      return `<li><button class="kat ${kategori === k.ad ? 'etkin' : ''}" data-kat="${esc(k.ad)}"><span class="ikon">${k.ikon}</span>${esc(k.ad)}<span class="sayi">${n}</span></button></li>`;
    }).join('');
  }
  $('katListe').addEventListener('click', (e) => {
    const b = e.target.closest('[data-kat]'); if (!b) return;
    kategori = kategori === b.dataset.kat ? null : b.dataset.kat;
    kategorileriCiz(); sayfaAc('oyunlar');
  });

  // ---------- oynatma listesi ----------
  function listeyiCiz() {
    $('liste').innerHTML = liste.map((id) => {
      const x = bul(id); if (!x) return '';
      return `<li data-id="${esc(id)}" class="${secili === id ? 'etkin' : ''}"><div class="kucuk-kapak">${kapakSVG(x.h.meta.kapak)}</div>
        <div><div class="ad">${esc(x.h.meta.baslik)}</div><div class="alt">${esc(x.h.meta.tur)} • ${Math.max(1, Math.round(x.sure / 60))} dk</div></div>
        <span class="ok"></span><button class="cikar" data-cikar="${esc(id)}" title="Listeden çıkar">✕</button></li>`;
    }).join('') || '<li class="bos" style="display:block">Liste boş. “Listeye Ekle” ile oyun ekleyin.</li>';
  }
  $('liste').addEventListener('click', (e) => {
    const c = e.target.closest('[data-cikar]');
    if (c) { e.stopPropagation(); liste = liste.filter((id) => id !== c.dataset.cikar); yaz('liste', liste); listeyiCiz(); return; }
    const li = e.target.closest('li[data-id]'); if (!li) return;
    sec(li.dataset.id, true);
  });
  $('listeyeEkle').addEventListener('click', () => {
    const disarida = hikayeler.filter((x) => !liste.includes(x.id));
    const p = pencere(`<h3>Listeye oyun ekle</h3>${disarida.length ? disarida.map((x) => `<div class="secim" data-ekle="${esc(x.id)}"><div class="kucuk-kapak">${kapakSVG(x.h.meta.kapak)}</div><div><b>${esc(x.h.meta.baslik)}</b><div style="color:var(--soluk);font-size:13px">${esc(x.h.meta.tur)}${x.kendi ? ' • Benim oyunum' : ''}</div></div></div>`).join('') : '<p class="bos">Bütün oyunlar zaten listede. Stüdyo sekmesinden yeni oyun yazabilirsiniz.</p>'}
      <div style="text-align:right;margin-top:12px"><button class="dugme kucuk" data-kapat>Kapat</button></div>`);
    p.kok.addEventListener('click', (e) => {
      const s = e.target.closest('[data-ekle]'); if (!s) return;
      liste.push(s.dataset.ekle); yaz('liste', liste); listeyiCiz(); s.remove(); tost('Listeye eklendi.');
    });
  });

  // ---------- oyun seçme / çalan kart ----------
  function sec(id, calsin) {
    const x = bul(id); if (!x) return;
    secili = id; yaz('secili', id);
    oyn.yukle(x.h);
    $('calanKapak').innerHTML = kapakSVG(x.h.meta.kapak);
    $('calanAd').textContent = x.h.meta.baslik;
    $('calanTur').textContent = `${x.h.meta.tur} Türü • ${Math.max(1, Math.round(x.sure / 60))} dk`;
    $('calanAciklama').textContent = x.h.meta.aciklama || '';
    $('kalp').classList.toggle('dolu', favoriler.has(id));
    $('sureToplam').textContent = sure(oyn.toplam());
    listeyiCiz(); altyaziGizle(); ciplerTemizle();
    if (calsin) baslat();
  }
  function baslat() {
    if (!secili) { if (liste.length) sec(liste[0]); else return; }
    oyn.oynat(0);
    if (sayfa !== 'ana' && sayfa !== 'studyo') sayfaAc('ana');
  }
  $('oynat').addEventListener('click', () => {
    if (oyn.durum === 'caliyor') oyn.duraklat();
    else if (oyn.durum === 'duraklatildi') oyn.devam();
    else baslat();
  });
  function siradaki(yon) {
    if (!liste.length) return null;
    if (karistir && yon > 0 && liste.length > 1) { let n; do { n = liste[Math.floor(Math.random() * liste.length)]; } while (n === secili); return n; }
    const i = liste.indexOf(secili);
    return liste[(i + yon + liste.length) % liste.length];
  }
  $('onceki').addEventListener('click', () => {
    if (oyn.durum !== 'durdu' && oyn.konum() > 5) { oyn.oynat(0); return; }
    const n = siradaki(-1); if (n) sec(n, oyn.durum !== 'durdu');
  });
  $('sonraki').addEventListener('click', () => { const n = siradaki(1); if (n) sec(n, oyn.durum !== 'durdu'); });
  $('kalp').addEventListener('click', () => {
    if (!secili) return;
    if (favoriler.has(secili)) favoriler.delete(secili); else { favoriler.add(secili); tost('Favorilerime eklendi ❤'); }
    yaz('favoriler', [...favoriler]); $('kalp').classList.toggle('dolu', favoriler.has(secili));
    if (sayfa === 'favoriler') sayfaAc('favoriler');
  });
  function dugmeDurum() {
    $('tekrarla').classList.toggle('acik', tekrarla); $('karistir').classList.toggle('acik', karistir);
  }
  $('tekrarla').addEventListener('click', () => { tekrarla = !tekrarla; yaz('tekrarla', tekrarla); dugmeDurum(); tost(tekrarla ? 'Oyun bitince yeniden başlayacak.' : 'Tekrarlama kapalı.'); });
  $('karistir').addEventListener('click', () => { karistir = !karistir; yaz('karistir', karistir); dugmeDurum(); tost(karistir ? 'Sıradaki oyun karışık seçilecek.' : 'Liste sırasıyla çalacak.'); });
  // kaydırıcıların dolu kısmı altın renkte
  const doldur = (r) => { const o = ((r.value - r.min) / (r.max - r.min)) * 100; r.style.background = `linear-gradient(90deg, #ffb300, #ffd84d ${o}%, #1d2f62 ${o}%)`; };
  document.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('input[type=range].altin')) doldur(e.target); });
  window.kaydiriciDoldur = () => document.querySelectorAll('input[type=range].altin').forEach(doldur);
  $('anaSes').value = ayar.ana; doldur($('anaSes')); $('anaSesY').textContent = Math.round(ayar.ana * 100) + '%';
  $('anaSes').addEventListener('input', (e) => { ayar.ana = +e.target.value; oyn.sesDuzeyi('ana', ayar.ana); $('anaSesY').textContent = Math.round(ayar.ana * 100) + '%'; $('sesIkon').textContent = ayar.ana > 0 ? '🔊' : '🔇'; yaz('ayar', ayar); });
  $('sesIkon').addEventListener('click', () => { const v = ayar.ana > 0 ? 0 : 0.85; $('anaSes').value = v; $('anaSes').dispatchEvent(new Event('input', { bubbles: true })); });
  // hızlı ses karıştırıcı: konuşma, arka plan (ortam), müzik, efekt — dinlerken anında değişir
  function karistiriciGuncelle() {
    document.querySelectorAll('.karistirici input[data-k]').forEach((r) => { r.value = ayar[r.dataset.k]; doldur(r); r.nextElementSibling.textContent = Math.round(ayar[r.dataset.k] * 100) + '%'; });
  }
  document.querySelectorAll('.karistirici input[data-k]').forEach((r) => r.addEventListener('input', () => {
    const k = r.dataset.k; ayar[k] = +r.value; r.nextElementSibling.textContent = Math.round(ayar[k] * 100) + '%';
    oyn.sesDuzeyi(k, ayar[k]); oniz.sesDuzeyi(k, ayar[k]); oyn.ayar[k] = ayar[k]; oniz.ayar[k] = ayar[k]; yaz('ayar', ayar);
  }));
  karistiriciGuncelle();
  // konuşma hızı (Ahenk her hızda yeniden seslendirir; değişiklik bir sonraki replikten itibaren geçerli)
  const hizR = $('hzHiz');
  const hizYaz = () => { hizR.value = ayar.hiz; doldur(hizR); hizR.nextElementSibling.textContent = ayar.hiz.toFixed(2).replace('.', ',') + '×'; };
  hizR.addEventListener('input', () => {
    ayar.hiz = +hizR.value; oyn.ayar.hiz = ayar.hiz; oniz.ayar.hiz = ayar.hiz; yaz('ayar', ayar); hizYaz();
    if (oyn.h) { oyn.sureler = oyn.h.adimlar.map((a, i) => (i < oyn.i ? oyn.sureler[i] : RT.toplamSure({ adimlar: [a], karakterler: oyn.h.karakterler }, ayar.hiz))); }
  });
  hizR.addEventListener('change', () => { hikayeler.forEach((x) => { x.sure = RT.toplamSure(x.h, ayar.hiz); }); listeyiCiz(); if (secili) $('calanTur').textContent = `${bul(secili).h.meta.tur} Türü • ${Math.max(1, Math.round(oyn.toplam() / 60))} dk`; tost('Konuşma hızı: ' + ayar.hiz.toFixed(2).replace('.', ',') + '×. Yeni hızdaki replikler ilk çalışta yeniden seslendirilir.', 3500); });
  hizYaz();

  // ilerleme çubuğu
  $('cubuk').addEventListener('click', (e) => {
    if (!oyn.h) return;
    const r = $('cubuk').getBoundingClientRect(); const oran = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    oyn.konumaGit(oran * oyn.toplam());
  });
  function ilerlemeGuncelle() {
    const top = oyn.toplam() || 1; const k = oyn.durum === 'durdu' ? 0 : oyn.konum();
    const o = Math.min(1, k / top) * 100;
    $('cubukDolu').style.width = o + '%'; $('tutamac').style.left = o + '%';
    $('sureSimdi').textContent = sure(k); $('sureToplam').textContent = sure(top);
  }

  // ---------- oynatıcı olayları ----------
  oyn.on('durum', (d) => {
    $('oynatIkon').innerHTML = d === 'caliyor' ? '<path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/>' : '<path d="M7 4v16l13-8z"/>';
    $('sahne').classList.toggle('oyunda', d !== 'durdu');
    if (d === 'durdu') { altyaziGizle(); ciplerTemizle(); $('sahneAd').classList.remove('var'); }
  });
  oyn.on('sure', () => { const x = bul(secili); if (x) { x.sure = oyn.toplam(); $('calanTur').textContent = `${x.h.meta.tur} Türü • ${Math.max(1, Math.round(x.sure / 60))} dk`; } });
  oyn.on('bitti', () => {
    if (tekrarla) { setTimeout(() => oyn.oynat(0), 1500); return; }
    const n = siradaki(1);
    if (n && liste.length > 1 && n !== secili) setTimeout(() => sec(n, true), 2500);
  });
  oyn.on('uyari', (m) => tost(m));
  // telefon sesi askıya aldıysa ilk dokunuşta devam et
  oyn.on('askida', () => {
    tost('Ses durakladı. Devam etmek için ekrana dokunun.', 6000);
    const devam = () => { if (oyn.c) oyn.c.resume(); document.removeEventListener('pointerdown', devam, true); };
    document.addEventListener('pointerdown', devam, true);
  });
  let ortamCipleri = [];
  oyn.on('sahne', (s) => {
    const ad = $('sahneAd'); ad.textContent = s.ad ? '🎬 ' + s.ad : ''; ad.classList.toggle('var', !!s.ad);
    ortamCipleri = s.ortamlar.map((id) => SM.ORTAM[id]).concat(s.muzik ? [SM.ORTAM[s.muzik]] : []);
    ciplerCiz();
  });
  let efektCipleri = [];
  oyn.on('efekt', (e) => {
    const t = SM.EFEKT[e.id]; if (!t) return;
    const kayit = { ad: t.ad, ikon: t.ikon };
    setTimeout(() => { efektCipleri.push(kayit); ciplerCiz(); setTimeout(() => { efektCipleri = efektCipleri.filter((x) => x !== kayit); ciplerCiz(); }, Math.max(1500, (e.sure || 1) * 1000)); }, (e.gecikme || 0) * 1000);
  });
  function ciplerCiz() {
    $('sesCipleri').innerHTML = ortamCipleri.map((o) => `<span class="cip">${o.ikon} ${esc(o.ad)}</span>`).join('') + efektCipleri.slice(-3).map((o) => `<span class="cip efekt">${o.ikon} ${esc(o.ad)}</span>`).join('');
  }
  function ciplerTemizle() { ortamCipleri = []; efektCipleri = []; ciplerCiz(); }
  oyn.on('konusma', (k) => {
    if (!ayar.altyazi && !k.okuma) { altyaziGizle(); return; }
    $('altKim').textContent = k.kisi; $('altNe').textContent = k.metin;
    $('altBekle').textContent = k.durum === 'hazirlaniyor' ? '🎙️ Ahenk seslendiriyor…' : (k.okuma ? '📖 Okuma modu: Türkçe ses bulunamadı, metni sesli okuyabilirsiniz.' : '');
    $('altyazi').classList.add('var');
  });
  oyn.on('adim', ({ a }) => { if (a.tip !== 'konusma' && a.tip !== 'efekt') $('altBekle').textContent = ''; });
  function altyaziGizle() { $('altyazi').classList.remove('var'); }

  // ---------- motor durumu ----------
  function motorDurumu() {
    const m = oyn.motor(); const A = S.A; const n = $('motorNokta'); const y = $('motorYazi');
    n.className = 'nokta';
    if (m === 'ahenk') {
      if (A.durum !== 'kapali') n.classList.add(A.durum);
      y.textContent = A.durum === 'hazir' ? `Seslendirme: Ahenk Cep (${A.kaynak})` : A.durum === 'yukleniyor' ? `Ahenk: ${A.mesaj}${A.yuzde ? ' %' + A.yuzde : ''}` : A.durum === 'hata' ? A.mesaj : 'Seslendirme: Ahenk Cep (ilk oynatmada açılır)';
    } else if (m === 'tarayici') { n.classList.add('hazir'); y.textContent = 'Seslendirme: tarayıcının Türkçe sesi' + (S.calisabilir() ? '' : ' (Ahenk için "baslat" ile açın)'); }
    else { n.classList.add('hata'); y.textContent = S.calisabilir() ? `Okuma modu (ses yok). ${A.durum === 'hata' ? A.mesaj : ''}` : 'Okuma modu: bu tarayıcı Ahenk\'i çalıştıramıyor. Chrome ya da Edge kullanın.'; }
    if (sayfa === 'ayarlar') ahenkKartiGuncelle();
    seritGuncelle();
  }
  // sahnedeki Ahenk şeridi: Ahenk yüklenirken ilerlemeyi, kullanılamıyorsa nedenini ve çözümünü gösterir
  function seritGuncelle() {
    const sr = $('ahenkSerit'); if (!sr) return;
    const m = oyn.motor(); const A = S.A;
    if (ayar.motor === 'tarayici' || ayar.motor === 'okuma' || (m === 'ahenk' && (A.durum === 'hazir' || A.durum === 'kapali'))) { sr.classList.add('gizli'); return; }
    sr.classList.remove('gizli');
    if (m === 'ahenk' && A.durum === 'yukleniyor') {
      sr.innerHTML = `🎙️ <b>Ahenk Türkçe sesi hazırlanıyor</b>${A.yuzde ? ' %' + A.yuzde : ''}<div class="cubuk-yuzde"><div style="width:${A.yuzde || 3}%"></div></div><span style="color:var(--soluk);font-weight:400">İlk açılışta bir kez (~20 MB), sonra internetsiz.</span>`;
      return;
    }
    sr.innerHTML = `⚠ <b>Ahenk sesi kapalı.</b> Şu an ${m === 'tarayici' ? 'tarayıcının sesi' : 'yalnızca alt yazı'} kullanılıyor.<br><button id="ahenkNasil">Ahenk'i aç</button>`;
    $('ahenkNasil').onclick = ahenkNasil;
  }
  function ahenkNasil() {
    const dosya = !S.calisabilir();
    const p = pencere(`<h3>🎙️ Ahenk Türkçe sesini açma</h3>
      ${dosya ? `<p>Uygulama dosyaya çift tıklanarak açılmış. Tarayıcılar bu şekilde açılan sayfada Ahenk'i çalıştırmaz.</p>
        <p><b>Bilgisayarda:</b> klasördeki <code>baslat.bat</code> (Windows) ya da <code>baslat.sh</code> (Pardus) ile açın.</p>
        <p><b>Telefon ve tablette:</b> uygulamayı GitHub Pages bağlantısından açın (README'de anlatılıyor).</p>`
      : `<p>${esc(S.A.mesaj || 'Ahenk henüz açılmadı.')}</p>
        <p>Ahenk'in ses modeli uygulamanın <code>ahenk/gomulu/</code> klasöründedir. Bu klasör eksikse uygulama klasörünü yeniden, eksiksiz kopyalayın. Tarayıcınız çok eskiyse Chrome, Edge ya da Firefox'u güncelleyin.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="dugme kucuk altin-d" id="ahenkIndir">🎙️ Ahenk'i yeniden başlat</button></div>`}
      <div style="text-align:right;margin-top:12px"><button class="dugme kucuk" data-kapat>Kapat</button></div>`);
    const b = p.kok.querySelector('#ahenkIndir');
    if (b) b.onclick = () => { ayar.motor = 'otomatik'; oyn.ayar.motor = 'otomatik'; yaz('ayar', ayar); S.A.hazirP = null; S.A.durum = 'kapali'; S.ahenkBaslat().catch(() => {}); p.kapat(); tost('Ahenk başlatılıyor…'); };
  }
  S.dinle(motorDurumu);
  if (window.speechSynthesis) speechSynthesis.addEventListener && speechSynthesis.addEventListener('voiceschanged', motorDurumu);

  // ---------- sayfalar ----------
  document.getElementById('sekmeler').addEventListener('click', (e) => {
    const b = e.target.closest('[data-sayfa]'); if (!b) return;
    if (b.dataset.sayfa === 'oyunlar') kategori = null;
    kategorileriCiz(); sayfaAc(b.dataset.sayfa);
  });
  function sayfaAc(ad) {
    sayfa = ad;
    document.querySelectorAll('.sekme').forEach((b) => b.classList.toggle('etkin', b.dataset.sayfa === ad));
    $('sayfaAna').classList.toggle('gizli', ad !== 'ana');
    $('sayfaDiger').classList.toggle('gizli', ad === 'ana');
    if (ad !== 'studyo') oniz.onizlemeKapat();
    const ic = $('sayfaIcerik');
    if (ad === 'oyunlar') ic.innerHTML = oyunlarSayfasi(kategori);
    else if (ad === 'favoriler') ic.innerHTML = favorilerSayfasi();
    else if (ad === 'studyo') studyoSayfasi(ic);
    else if (ad === 'hakkinda') ic.innerHTML = hakkindaSayfasi();
    else if (ad === 'ayarlar') ayarlarSayfasi(ic);
  }
  function kartlar(dizi) {
    if (!dizi.length) return '';
    return `<div class="kartlar">${dizi.map((x) => `<button class="kart" data-oyun="${esc(x.id)}"><div class="kapak-b">${kapakSVG(x.h.meta.kapak)}</div><div class="icerik"><div class="ad">${esc(x.h.meta.baslik)}</div><div class="alt">${esc(x.h.meta.tur)} • ${Math.max(1, Math.round(x.sure / 60))} dk ${favoriler.has(x.id) ? '• ❤' : ''}</div>${x.kendi ? '<span class="etiket">Benim oyunum</span>' : ''}</div></button>`).join('')}</div>`;
  }
  $('sayfaIcerik').addEventListener('click', (e) => {
    const k = e.target.closest('[data-oyun]'); if (!k) return;
    if (!liste.includes(k.dataset.oyun)) { liste.push(k.dataset.oyun); yaz('liste', liste); }
    sec(k.dataset.oyun, true); sayfaAc('ana');
  });
  function oyunlarSayfasi(kat) {
    const k = kat && KATEGORILER.find((x) => x.ad === kat);
    const d = k ? hikayeler.filter((x) => x.h.meta.kategoriler.some((c) => katEsle(c) === k)) : hikayeler;
    return `<h2>${k ? k.ikon + ' ' + esc(k.ad) : '🎧 Bütün Oyunlar'}</h2>${kartlar(d) || '<div class="bos"><b>🎭</b>Bu kategoride henüz oyun yok. Stüdyo sekmesinden ilk oyunu siz yazın!</div>'}`;
  }
  function favorilerSayfasi() {
    const d = hikayeler.filter((x) => favoriler.has(x.id));
    return `<h2>⭐ Favorilerim</h2>${kartlar(d) || '<div class="bos"><b>💛</b>Henüz favori oyun yok. Çalan oyunun yanındaki kalbe dokunun.</div>'}`;
  }

  // ---------- stüdyo ----------
  const SABLON = `# Başlık: Benim Radyo Oyunum
# Tür: Macera
# Kategoriler: Macera, Çocuk Oyunları
# Kapak: istasyon
# Açıklama: Kısa bir açıklama yazın.
# Karakterler: ANLATICI=anlatici, ALİ=cocuk, KONDÜKTÖR=kalin

[sahne: Tren istasyonu | ortam: istasyon | müzik: neseli]
ANLATICI: Ali, elinde biletiyle istasyona girdi. {adim 6 tas}
{anons}
ALİ: Trenim nerede kaldı acaba?
{tren_gelis devam}
ANLATICI: Tam o sırada uzaktan bir düdük sesi duyuldu.
KONDÜKTÖR: Ankara treni! Yolcular binsin!

[sahne: Trenin içi | ortam: tren_ici]
ALİ: Yolculuk başlıyor! {tren_duduk}
(2)
`;
  let taslakId = null; let atolyeSekme = 'efekt';
  function studyoSayfasi(ic) {
    const taslak = oku('taslak', null);
    ic.innerHTML = `<h2>🎙️ Stüdyo: Kendi Radyo Oyununu Yaz</h2>
      <div class="studyo">
        <div>
          <div class="arac-cubugu">
            <button class="dugme kucuk" id="stYeni">📄 Yeni</button>
            <button class="dugme kucuk" id="stDuz">📝 Düz metinden hikâye</button>
            <button class="dugme kucuk" id="stOto">✨ Sesleri otomatik ekle</button>
            <button class="dugme kucuk" id="stAc">📂 Oyunu düzenle</button>
            <button class="dugme kucuk altin-d" id="stDinle">▶ Dinle</button>
            <button class="dugme kucuk" id="stKaydet">💾 Kaydet</button>
            <button class="dugme kucuk" id="stHazirla">🎙️ Seslendirmeyi hazırla</button>
            <button class="dugme kucuk" id="stDisa">⬇ Dışa aktar</button>
            <label class="dugme kucuk" style="cursor:pointer">⬆ İçe aktar<input type="file" id="stIce" accept=".txt,.json,text/plain,application/json" multiple hidden></label>
            <button class="dugme kucuk" id="stSil">🗑 Sil</button>
          </div>
          <textarea class="editor" id="editor" spellcheck="false"></textarea>
          <div class="uyarilar" id="stUyari"></div>
          <div class="cubuk-yuzde gizli" id="stCubuk"><div></div></div>
        </div>
        <div>
          <h3 style="margin-top:0">🎧 Ses Atölyesi</h3>
          <div class="atolye-sekme" id="atolyeSekme">
            <button data-s="efekt">Efektler</button><button data-s="ortam">Ortamlar</button><button data-s="muzik">Müzikler</button><button data-s="ses">Karakter sesleri</button><button data-s="kilavuz">Kılavuz</button>
          </div>
          <div id="atolye"></div>
        </div>
      </div>`;
    const ed = $('editor');
    ed.value = taslak && taslak.metin ? taslak.metin : SABLON; taslakId = taslak ? taslak.id : null;
    const denetle = () => {
      const h = RT.cozumle(ed.value);
      const konus = h.adimlar.filter((a) => a.tip === 'konusma').length;
      $('stUyari').innerHTML = (h.hatalar.length ? h.hatalar.map((x) => `<div class="kotu">⚠ ${esc(x)}</div>`).join('') : '<div class="iyi">✔ Yazım doğru.</div>') +
        `<div style="color:var(--soluk)">${h.adimlar.filter((a) => a.tip === 'sahne').length} sahne • ${konus} replik • ${Object.keys(h.karakterler).length} karakter • yaklaşık ${Math.max(1, Math.round(RT.toplamSure(h, ayar.hiz) / 60))} dk</div>`;
      yaz('taslak', { id: taslakId, metin: ed.value });
      return h;
    };
    let zaman; ed.addEventListener('input', () => { clearTimeout(zaman); zaman = setTimeout(denetle, 300); });
    denetle();
    const ekle = (metin) => {
      const b = ed.selectionStart, s = ed.selectionEnd;
      ed.value = ed.value.slice(0, b) + metin + ed.value.slice(s); ed.focus(); ed.selectionStart = ed.selectionEnd = b + metin.length; denetle();
    };
    $('stYeni').onclick = () => { if (ed.value.trim() && !confirm('Yeni bir oyuna başlansın mı? Kaydedilmemiş değişiklikler silinir.')) return; taslakId = null; ed.value = SABLON; denetle(); };
    $('stAc').onclick = () => {
      const p = pencere(`<h3>Hangi oyunu düzenleyelim?</h3>${hikayeler.map((x) => `<div class="secim" data-ac="${esc(x.id)}"><div class="kucuk-kapak">${kapakSVG(x.h.meta.kapak)}</div><div><b>${esc(x.h.meta.baslik)}</b><div style="color:var(--soluk);font-size:13px">${x.kendi ? 'Benim oyunum' : 'Hazır oyun (kopyası düzenlenir)'}</div></div></div>`).join('')}<div style="text-align:right;margin-top:12px"><button class="dugme kucuk" data-kapat>Kapat</button></div>`);
      p.kok.addEventListener('click', (e) => { const s = e.target.closest('[data-ac]'); if (!s) return; const x = bul(s.dataset.ac); taslakId = x.kendi ? x.id : null; ed.value = x.metin.trim() + '\n'; denetle(); p.kapat(); });
    };
    $('stDinle').onclick = () => {
      const h = denetle();
      if (!h.adimlar.some((a) => a.tip === 'konusma' || a.tip === 'efekt')) { tost('Önce birkaç satır yazın.'); return; }
      const id = '__taslak'; let x = bul(id);
      if (!x) { x = { id, kendi: true, gecici: true }; hikayeler.push(x); }
      x.metin = ed.value; x.h = h; x.sure = RT.toplamSure(h, ayar.hiz);
      sec(id, true); sayfaAc('ana');
    };
    $('stKaydet').onclick = () => {
      const h = denetle();
      const kendi = oku('kendi', []);
      if (!taslakId) taslakId = 'kendi_' + Date.now().toString(36);
      const i = kendi.findIndex((x) => x.id === taslakId);
      if (i >= 0) kendi[i].metin = ed.value; else kendi.push({ id: taslakId, metin: ed.value });
      yaz('kendi', kendi);
      if (!liste.includes(taslakId)) { liste.push(taslakId); yaz('liste', liste); }
      hikayeleriYukle(); hikayeler = hikayeler.filter((x) => x.id !== '__taslak'); kategorileriCiz(); listeyiCiz();
      tost(`“${h.meta.baslik}” kaydedildi ve oynatma listesine eklendi.`);
    };
    $('stSil').onclick = () => {
      if (!taslakId) { tost('Bu oyun henüz kaydedilmedi.'); return; }
      if (!confirm('Bu oyun silinsin mi?')) return;
      yaz('kendi', oku('kendi', []).filter((x) => x.id !== taslakId)); liste = liste.filter((x) => x !== taslakId); yaz('liste', liste);
      taslakId = null; ed.value = SABLON; hikayeleriYukle(); kategorileriCiz(); listeyiCiz(); denetle(); tost('Silindi.');
    };
    $('stDisa').onclick = () => disaAktarPenceresi({ metin: ed.value, id: taslakId });
    $('stIce').onchange = async (e) => {
      const dosyalar = [...e.target.files]; e.target.value = ''; if (!dosyalar.length) return;
      let gelen = [];
      try { for (const f of dosyalar) gelen = gelen.concat(DisaAktar.oku(f.name, await f.text())); } catch (er) { tost('Dosya okunamadı: ' + er.message, 5000); return; }
      if (!gelen.length) { tost('Dosyada hikâye bulunamadı.'); return; }
      if (gelen.length === 1) {
        ed.value = gelen[0].metin.replace(/^\/\/.*\n?/gm, '').trim() + '\n'; taslakId = null; denetle();
        if (DisaAktar.etiketsiz(ed.value)) { if (confirm('Bu metinde ses etiketi yok. Sesler otomatik eklensin mi?')) otoUygula(); }
        else tost('Hikâye yüklendi. Kaydetmeyi unutmayın.');
        return;
      }
      const kendi = oku('kendi', []);
      gelen.forEach((x, i) => { const id = 'kendi_' + Date.now().toString(36) + i; kendi.push({ id, metin: DisaAktar.etiketsiz(x.metin) ? OtoSes.uygula(x.metin).metin : x.metin }); if (!liste.includes(id)) liste.push(id); });
      yaz('kendi', kendi); yaz('liste', liste); hikayeleriYukle(); kategorileriCiz(); listeyiCiz();
      tost(gelen.length + ' hikâye içe aktarıldı ve oynatma listesine eklendi.', 4000);
    };
    let geriAl = null;
    const otoUygula = () => {
      const once = ed.value;
      const r = OtoSes.uygula(ed.value);
      ed.value = r.metin; denetle(); geriAl = once;
      const p = pencere(`<h3>✨ Sesler eklendi</h3>
        <p>${r.rapor.sahne} sahne, ${r.rapor.efekt} efekt${r.rapor.karakter ? ', ' + r.rapor.karakter + ' karakter' : ''} bulundu.</p>
        <p>Arka plan sesleri: ${r.rapor.ortamlar.map((o) => SM.ORTAM[o] ? SM.ORTAM[o].ikon + ' ' + esc(SM.ORTAM[o].ad) : o).join(', ') || '—'}<br>Müzik: ${r.rapor.muzikler.map((o) => SM.ORTAM[o] ? SM.ORTAM[o].ikon + ' ' + esc(SM.ORTAM[o].ad) : o).join(', ') || '—'}</p>
        <p style="color:var(--soluk);font-size:14px">Sesler metindeki yer, hava ve olay kelimelerine göre seçildi. Yazıda dilediğiniz gibi düzeltebilir, Ses Atölyesi'nden yenilerini ekleyebilirsiniz. Karakter seslerini <code># Karakterler:</code> satırından değiştirebilirsiniz.</p>
        <div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="dugme kucuk" id="otoGeri">↩ Geri al</button><button class="dugme kucuk altin-d" id="otoDinle">▶ Dinle</button><button class="dugme kucuk" data-kapat>Tamam</button></div>`);
      p.kok.querySelector('#otoGeri').onclick = () => { if (geriAl != null) { ed.value = geriAl; geriAl = null; denetle(); } p.kapat(); };
      p.kok.querySelector('#otoDinle').onclick = () => { p.kapat(); $('stDinle').click(); };
    };
    $('stOto').onclick = () => {
      if (!ed.value.trim()) { tost('Önce hikâyenizi yazın ya da yapıştırın.'); return; }
      if (!DisaAktar.etiketsiz(ed.value) && !confirm('Bu metinde zaten ses etiketleri var. Var olanlara dokunulmadan, etiketsiz paragraflara ses eklensin mi?')) return;
      otoUygula();
    };
    $('stDuz').onclick = () => {
      const p = pencere(`<h3>📝 Düz metinden hikâye</h3>
        <p style="font-size:14px;color:var(--soluk);margin-top:0">Hikâyenizi olduğu gibi yapıştırın. Paragrafları boş satırla ayırın. Konuşmaları <code>Ali: Merhaba!</code>, <code>— Merhaba, dedi Ali.</code> ya da <code>"Merhaba," dedi Ali.</code> biçiminde yazabilirsiniz. Ortam sesleri, efektler, müzik ve karakter sesleri otomatik eklenir.</p>
        <input id="duzBaslik" placeholder="Hikâyenin adı" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--kenar);background:#071330;margin-bottom:8px">
        <textarea id="duzMetin" class="editor" style="height:280px" placeholder="Bir sonbahar sabahı Elif okula gitmek için evden çıktı. Rüzgâr sert esiyordu..."></textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button class="dugme kucuk" data-kapat>Vazgeç</button><button class="dugme kucuk altin-d" id="duzTamam">✨ Sesleri ekle</button></div>`);
      p.kok.querySelector('#duzTamam').onclick = () => {
        const b = p.kok.querySelector('#duzBaslik').value.trim(); const m = p.kok.querySelector('#duzMetin').value.trim();
        if (!m) { tost('Önce hikâyeyi yapıştırın.'); return; }
        p.kapat(); taslakId = null; ed.value = (b ? '# Başlık: ' + b + '\n\n' : '') + m; otoUygula();
      };
    };
    $('stHazirla').onclick = async () => {
      const h = denetle();
      if (!S.calisabilir()) { tost('Bu tarayıcı Ahenk\'i çalıştıramıyor. Chrome ya da Edge kullanın.', 5000); return; }
      const cub = $('stCubuk'); cub.classList.remove('gizli');
      const konus = h.adimlar.filter((a) => a.tip === 'konusma'); const btn = $('stHazirla'); btn.disabled = true;
      try {
        for (let i = 0; i < konus.length; i++) {
          const a = konus[i]; const pr = RT.profilAl(h, a.kisi);
          btn.textContent = `🎙️ ${i + 1} / ${konus.length}`; cub.firstChild.style.width = ((i / konus.length) * 100) + '%';
          await S.uret(a.metin, (pr.tempo * ayar.hiz) / pr.perde);
        }
        cub.firstChild.style.width = '100%'; tost('Bütün replikler seslendirildi. Artık anında çalar ✔');
      } catch (e) { tost('Seslendirilemedi: ' + (S.A.mesaj || e.message), 6000); }
      btn.disabled = false; btn.textContent = '🎙️ Seslendirmeyi hazırla'; setTimeout(() => cub.classList.add('gizli'), 1500);
    };
    // ses atölyesi
    const atolyeCiz = () => {
      document.querySelectorAll('#atolyeSekme button').forEach((b) => b.classList.toggle('etkin', b.dataset.s === atolyeSekme));
      const a = $('atolye');
      if (atolyeSekme === 'efekt') {
        a.innerHTML = `<div class="ses-izgara">${Object.entries(SM.EFEKT).map(([id, e]) => `<div class="ses-kart" data-efekt="${id}" role="button" tabindex="0" title="Dinlemek için tıklayın"><span class="i">${e.ikon}</span><span><span class="a">${esc(e.ad)}</span><br><span class="k">{${id}}</span></span><button class="ekle" data-ekle="{${id}}" title="Yazıya ekle">+</button></div>`).join('')}</div>`;
      } else if (atolyeSekme === 'ortam' || atolyeSekme === 'muzik') {
        const m = atolyeSekme === 'muzik';
        a.innerHTML = `<p style="margin:0 0 8px;font-size:14px;color:var(--soluk)">Dokununca sürekli çalar, tekrar dokununca durur. Sahne satırında <code>${m ? 'müzik: ad' : 'ortam: ad, ad'}</code> diye kullanılır.</p><div class="ses-izgara">${Object.entries(SM.ORTAM).filter(([, o]) => !!o.muzik === m).map(([id, o]) => `<div class="ses-kart ${oniz.onizleme && oniz.onizleme.id === id ? 'caliyor' : ''}" data-ortam="${id}" role="button" tabindex="0"><span class="i">${o.ikon}</span><span><span class="a">${esc(o.ad)}</span><br><span class="k">${id}</span></span><button class="ekle" data-ekle="${m ? `[sahne: Yeni sahne | müzik: ${id}]` : `[sahne: Yeni sahne | ortam: ${id}]`}\n" title="Yeni sahne olarak ekle">+</button></div>`).join('')}</div>`;
      } else if (atolyeSekme === 'ses') {
        a.innerHTML = `<p style="margin:0 0 8px;font-size:14px;color:var(--soluk)">Ahenk tek bir sesle konuşur; karakterler ses perdesi ve hızıyla ayrılır. <code># Karakterler: ALİ=cocuk</code> — hızını da ayarlamak için <code>ALİ=cocuk:1.2</code>. Genel konuşma hızı ana ekrandaki ⏩ kaydırıcısındadır.</p><div class="ses-izgara">${Object.entries(RT.PROFIL).map(([id, p]) => `<div class="ses-kart" data-profil="${id}" role="button" tabindex="0"><span class="i">🗣️</span><span><span class="a">${esc(p.ad)}</span><br><span class="k">=${id}</span></span></div>`).join('')}</div>`;
      } else {
        a.innerHTML = `<div class="kilavuz">${KILAVUZ}</div>`;
      }
    };
    $('atolyeSekme').onclick = (e) => { const b = e.target.closest('[data-s]'); if (!b) return; atolyeSekme = b.dataset.s; atolyeCiz(); };
    $('atolye').onclick = async (e) => {
      const ek = e.target.closest('[data-ekle]');
      if (ek) { e.stopPropagation(); ekle(ek.dataset.ekle.startsWith('[') ? '\n' + ek.dataset.ekle : ek.dataset.ekle); return; }
      const ef = e.target.closest('[data-efekt]');
      if (ef) { ef.classList.add('caliyor'); const d = await oniz.efektDinle(ef.dataset.efekt); setTimeout(() => ef.classList.remove('caliyor'), Math.max(600, d * 1000)); return; }
      const or = e.target.closest('[data-ortam]');
      if (or) { await oniz.ortamDinle(or.dataset.ortam); atolyeCiz(); return; }
      const pr = e.target.closest('[data-profil]');
      if (pr) {
        const p = RT.PROFIL[pr.dataset.profil];
        const h = RT.cozumle(`# Karakterler: SES=${pr.dataset.profil}\nSES: Merhaba! Ben radyo tiyatrosunun ${p.ad.toLocaleLowerCase('tr')} sesiyim.`);
        pr.classList.add('caliyor'); oniz.yukle(h); await oniz.oynat(0); pr.classList.remove('caliyor');
      }
    };
    atolyeCiz();
  }

  const KILAVUZ = `
    <table>
      <tr><td><code># Başlık: …</code></td><td>Oyunun adı. Ayrıca <code># Tür:</code>, <code># Kategoriler:</code>, <code># Açıklama:</code>, <code># Kapak:</code></td></tr>
      <tr><td><code># Karakterler: ALİ=cocuk</code></td><td>Karakter sesleri: anlatici, kadin, erkek, kalin, cocuk, yasli, genc, robot, dev, peri. Karaktere özel konuşma hızı: <code>ALİ=cocuk:1.2</code> (1,2 kat hızlı), <code>DEDE=yasli:0.8</code> (daha yavaş).</td></tr>
      <tr><td><code>[sahne: Gar | ortam: istasyon, yagmur | müzik: gerilim]</code></td><td>Yeni sahne. Ortam sesleri sahne boyunca çalar, konuşurken kısılır. <code>| yankı</code> eklerseniz sesler yankılanır.</td></tr>
      <tr><td><code>ALİ: Merhaba!</code></td><td>Konuşma. Adı olmayan satırları anlatıcı okur.</td></tr>
      <tr><td><code>ALİ (telefon): Alo?</code></td><td>Ses efekti: telefon, telsiz, robot, yankı, fısıltı, mağara</td></tr>
      <tr><td><code>Kapı açıldı. {kapi_ac}</code></td><td>Efekt cümlenin o noktasında çalar.</td></tr>
      <tr><td><code>{adim 6 cakil}</code></td><td>Tek başına efekt; bitince devam eder. Sayı: kaç kez. Zemin: tas, cakil, tahta, kar. Ayrıca: uzak, yuksek, sol, sag, uzun.</td></tr>
      <tr><td><code>{tren_gelis devam}</code></td><td>Efekti başlatır, beklemeden sonraki satıra geçer.</td></tr>
      <tr><td><code>(2)</code></td><td>2 saniye sessizlik.</td></tr>
      <tr><td><code>// not</code></td><td>Açıklama satırı, oynatılmaz.</td></tr>
    </table>
    <p><b>✨ Otomatik ses:</b> Hikâyenizi düz metin olarak yazıp “Sesleri otomatik ekle” derseniz uygulama yer (istasyon, orman, deniz, şehir…), hava (yağmur, rüzgâr, fırtına, gece), ruh hâli (neşeli, gerilim, hüzün, masal) ve olay (kapı çaldı, koştu, tren geldi, köpek havladı…) kelimelerine bakarak sesleri kendisi yerleştirir. Sonra dilediğiniz gibi düzeltebilirsiniz.</p>
    <p>Kapak seçenekleri: ${window.KAPAK_TURLERI.join(', ')}.</p>`;

  // ---------- hakkında ----------
  function hakkindaSayfasi() {
    return `<h2>🎭 Uygulama Hakkında</h2>
      <p><b>Radyo Tiyatro</b>, hikâyeleri seslendirme, ortam sesleri ve efektlerle canlandıran bir dinleme ve yazma uygulamasıdır. Rüzgâr eser, tren perona girer, kapı gıcırdar; öğrenciler gözlerini kapatıp hikâyeyi hayal eder.</p>
      <h3>Amaç</h3>
      <p>Dinleme becerisini, hayal gücünü ve yaratıcı yazmayı desteklemek. Öğrenciler hazır oyunları dinler, sonra Stüdyo'da kendi radyo oyunlarını yazar, sesleri ve karakterleri kendileri seçer.</p>
      <h3>Kimler için?</h3>
      <p>Ortaokul öğrencileri ve öğretmenleri için; Türkçe, bilişim teknolojileri, drama ve sosyal bilgiler derslerinde, akıllı tahtada ya da bilgisayar laboratuvarında kullanılabilir.</p>
      <h3>Etkili kullanım</h3>
      <ul>
        <li><b>Dinle ve tahmin et:</b> Oyunu sahne aralarında durdurun; öğrenciler sesleri duyarak "Neredeyiz? Ne oldu?" sorusunu yanıtlasın.</li>
        <li><b>Ses avcısı:</b> Ses Atölyesi'ndeki efektleri gözler kapalı dinletin, öğrenciler hangi ses olduğunu bulsun.</li>
        <li><b>Grup yazımı:</b> Her grup bir sahne yazsın; Stüdyo'da birleştirip sınıfça dinleyin.</li>
        <li><b>Hazırlık:</b> Derse girmeden önce Stüdyo'daki “Seslendirmeyi hazırla” ile oyunu bir kez seslendirin; derste anında çalar.</li>
        <li><b>Paylaşım:</b> “İndir” düğmesi oyunu tek bir WAV ses dosyası yapar; okul radyosunda ya da veli toplantısında çalabilirsiniz.</li>
      </ul>
      <h3>İnternetsiz çalışma</h3>
      <p>Bütün efektler ve ortam sesleri kodla üretilir, ses dosyası gerekmez. Seslendirme için Ahenk Cep modeli uygulamanın içindedir ve tarayıcıda çalışır; internet hiç gerekmez. <code>index.html</code> dosyasına çift tıklamanız yeterli. <code>baslat</code> dosyasıyla açarsanız Ahenk birden çok işlemci çekirdeği kullanır ve daha hızlı seslendirir.</p>
      <h3>Telefon ve tablette</h3>
      <p>Uygulamayı GitHub Pages bağlantısından açın, bir kez oynatın (Ahenk sesi iner), sonra tarayıcı menüsünden “Ana ekrana ekle” deyin. Bundan sonra internetsiz çalışır.</p>
      <h3>Hikâye yazım kılavuzu</h3>
      <div class="kilavuz">${KILAVUZ}</div>
      <h3>Emeği geçenler ve lisanslar</h3>
      <ul>
        <li>Seslendirme: <b>Ahenk</b> (https://github.com/ozguradmin/ahenk-turkish-tts), CC BY 4.0. Ahenk Cep ağırlıkları CC BY 4.0; kod Apache-2.0. Veri: <i>Alania Turkish Synthetic Speech by PatientDesk AI</i> ve <i>Alania Turkish Domain Text by PatientDesk AI</i> (CC BY 4.0). Taban model: EMA Lightning (Apache-2.0).</li>
        <li><b>Sentetik ses:</b> Oyunlardaki konuşmalar yapay zekâ ile üretilmiştir, gerçek bir kişinin sesi değildir.</li>
        <li>onnxruntime-web (Microsoft, MIT). Yazı tipleri: Nunito ve Pacifico (SIL Open Font License).</li>
        <li>Efektler, ortam sesleri, müzikler, kapaklar ve hazır oyun metinleri bu uygulama için yazılmıştır.</li>
      </ul>`;
  }

  // ---------- ayarlar ----------
  function ayarlarSayfasi(ic) {
    const motorlar = [['otomatik', 'Otomatik'], ['ahenk', 'Ahenk Cep (önerilen)'], ['tarayici', 'Tarayıcının sesi'], ['okuma', 'Okuma modu (ses yok)']];
    const sesler = [['konusmaSes', 'Konuşma'], ['efektSes', 'Efektler'], ['ortamSes', 'Ortam sesleri'], ['muzikSes', 'Müzik'], ['kisma', 'Konuşurken ortamı kıs']];
    ic.innerHTML = `<h2>⚙️ Ayarlar</h2>
      <div class="ayar-grup"><h3>Seslendirme motoru</h3>
        <div class="secenek">${motorlar.map(([v, a]) => `<label><input type="radio" name="motor" value="${v}" ${ayar.motor === v ? 'checked' : ''}> ${a}</label>`).join('')}</div>
        <div id="ahenkKart" style="margin-top:12px"></div>
      </div>
      <div class="ayar-grup"><h3>Konuşma hızı</h3>
        <div class="ayar-satir"><label for="hiz">Genel hız</label><input type="range" class="altin" id="hiz" min="0.7" max="1.3" step="0.05" value="${ayar.hiz}"><span id="hizY">${ayar.hiz.toFixed(2)}</span></div>
      </div>
      <div class="ayar-grup"><h3>Ses düzeyleri</h3>
        ${sesler.map(([k, a]) => `<div class="ayar-satir"><label for="s_${k}">${a}</label><input type="range" class="altin" id="s_${k}" data-k="${k}" min="0" max="${k === 'kisma' ? 1 : 1.5}" step="0.05" value="${ayar[k]}"><span>${Math.round(ayar[k] * 100)}%</span></div>`).join('')}
      </div>
      <div class="ayar-grup"><h3>Görünüm ve performans</h3>
        <label><input type="checkbox" id="altyaziAc" ${ayar.altyazi ? 'checked' : ''}> Sahnede alt yazıyı göster</label><br>
        <label><input type="checkbox" id="hafifAc" ${ayar.hafif ? 'checked' : ''}> Hafif mod (telefon ve tablet için önerilir)</label>
        <p style="margin:6px 0 0;font-size:14px;color:var(--soluk)">Hafif modda yağmur damlası, ateş çıtırtısı gibi sık tekrarlanan küçük sesler seyreltilir ve ekran daha az yenilenir; zayıf cihazlarda cızırtı ve takılma önlenir. Telefonlarda kendiliğinden açıktır.</p>
      </div>
      <div class="ayar-grup"><h3>Önbellek</h3>
        <p id="onbellekBilgi" style="margin:0 0 8px">Hesaplanıyor…</p>
        <button class="dugme kucuk" id="onbellekSil">🗑 Seslendirme önbelleğini temizle</button>
      </div>`;
    ic.querySelectorAll('input[name=motor]').forEach((r) => r.onchange = () => { ayar.motor = r.value; oyn.ayar.motor = r.value; oniz.ayar.motor = r.value; yaz('ayar', ayar); motorDurumu(); ahenkKartiGuncelle(); });
    $('hiz').oninput = (e) => { ayar.hiz = +e.target.value; oyn.ayar.hiz = ayar.hiz; oniz.ayar.hiz = ayar.hiz; $('hizY').textContent = ayar.hiz.toFixed(2); yaz('ayar', ayar); hizYaz(); };
    ic.querySelectorAll('[data-k]').forEach((r) => r.oninput = () => { const k = r.dataset.k; ayar[k] = +r.value; r.nextElementSibling.textContent = Math.round(ayar[k] * 100) + '%'; oyn.sesDuzeyi(k, ayar[k]); oniz.sesDuzeyi(k, ayar[k]); oyn.ayar[k] = ayar[k]; oniz.ayar[k] = ayar[k]; yaz('ayar', ayar); karistiriciGuncelle(); });
    $('altyaziAc').onchange = (e) => { ayar.altyazi = e.target.checked; yaz('ayar', ayar); };
    $('hafifAc').onchange = (e) => { ayar.hafif = e.target.checked; SM.yogunluk = ayar.hafif ? 0.5 : 1; yaz('ayar', ayar); };
    $('onbellekSil').onclick = async () => { if (!confirm('Hazırlanmış bütün seslendirmeler silinsin mi?')) return; await S.onbellekTemizle(); onbellekBilgi(); tost('Önbellek temizlendi.'); };
    onbellekBilgi(); ahenkKartiGuncelle(); window.kaydiriciDoldur();
  }
  async function onbellekBilgi() { const n = await S.onbellekSay(); const e = $('onbellekBilgi'); if (e) e.textContent = `${n} replik seslendirilmiş ve bu tarayıcıda saklanıyor.`; }
  function ahenkKartiGuncelle() {
    const k = $('ahenkKart'); if (!k) return;
    const A = S.A;
    let ic = '';
    if (!S.calisabilir()) {
      ic = `<p style="margin:0">⚠ Bu tarayıcı Ahenk'i çalıştıramıyor. Chrome, Edge ya da Firefox'un güncel sürümünü kullanın.</p>`;
    } else {
      const renk = A.durum === 'hazir' ? '#67e8a5' : A.durum === 'hata' ? '#ff9b9b' : 'var(--altin)';
      ic = `<p style="margin:0 0 6px"><b style="color:${renk}">Ahenk Cep: ${A.durum === 'hazir' ? 'hazır ✔' : A.durum === 'yukleniyor' ? 'yükleniyor…' : A.durum === 'hata' ? 'açılamadı' : 'henüz açılmadı'}</b> ${A.durum === 'hazir' && A.bilgi ? `(${A.kaynak}, ${A.bilgi.threads} iş parçacığı)` : ''}</p>
        ${A.mesaj && A.durum !== 'hazir' ? `<p style="margin:0 0 6px;color:var(--soluk)">${esc(A.mesaj)}</p>` : ''}
        ${A.durum === 'yukleniyor' ? `<div class="cubuk-yuzde"><div style="width:${A.yuzde}%"></div></div>` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="dugme kucuk altin-d" id="ahenkAc" ${A.durum === 'hazir' || A.durum === 'yukleniyor' ? 'disabled' : ''}>🎙️ Ahenk'i başlat</button>
          <button class="dugme kucuk" id="ahenkDene" ${A.durum !== 'hazir' ? 'disabled' : ''}>🔊 Dene</button>
        </div>
        <p style="margin:8px 0 0;font-size:14px;color:var(--soluk)">Ahenk'in ses modeli uygulamanın içindedir (<code>ahenk/gomulu/</code>); internet gerekmez. <code>baslat</code> ile açıldığında birden çok işlemci çekirdeği kullanır ve daha hızlı seslendirir.</p>`;
    }
    k.innerHTML = ic;
    const ac = $('ahenkAc'); if (ac) ac.onclick = () => { A.hazirP = null; S.ahenkBaslat().catch(() => {}); };
    const dn = $('ahenkDene'); if (dn) dn.onclick = async () => { const h = RT.cozumle('ANLATICI: Merhaba! Radyo tiyatrosuna hoş geldiniz. Hayal et, dinle, yaşa.'); oniz.ayar.motor = 'ahenk'; oniz.yukle(h); await oniz.oynat(0); oniz.ayar.motor = ayar.motor; };
  }

  // ---------- indir (WAV) ----------
  function dosyaAdi(s) { return String(s || 'radyo-tiyatro').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, ' ') || 'radyo-tiyatro'; }
  function indirDosya(blob, ad) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = ad; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function wavAktar(x) {
    if (!S.calisabilir()) { tost('Bu tarayıcı Ahenk\'i çalıştıramıyor; ses dosyası için Chrome ya da Edge kullanın.', 5000); return; }
    let iptal = false;
    const p = pencere(`<h3>🎧 “${esc(x.h.meta.baslik)}” ses dosyası hazırlanıyor</h3><p id="inY">Başlıyor…</p><div class="cubuk-yuzde"><div id="inC"></div></div><p style="font-size:13px;color:var(--soluk)">Konuşmalar Ahenk ile seslendirilir; ortam sesleri, müzik ve efektler senaryodaki yerlerinde karıştırılır. İlk seferde birkaç dakika sürebilir.</p><div style="text-align:right"><button class="dugme kucuk" data-kapat>Vazgeç</button></div>`, () => { iptal = true; });
    try {
      const blob = await RT.disaAktar(x.h, Object.assign({}, ayar), (o, m) => { if (iptal) throw new Error('iptal'); const y = $('inY'); if (y) { y.textContent = m; $('inC').style.width = Math.round(o * 100) + '%'; } });
      if (iptal) return;
      indirDosya(blob, dosyaAdi(x.h.meta.baslik) + '.wav');
      p.kapat(); tost('Ses dosyası indirildi 🎧');
    } catch (e) {
      if (iptal || e.message === 'iptal') return;
      const y = $('inY'); if (y) y.textContent = 'Olmadı: ' + (S.A.durum === 'hata' ? S.A.mesaj : e.message);
    }
  }
  // x: {metin, id?}  — çalan oyun ya da Stüdyo'daki metin
  function disaAktarPenceresi(x) {
    const h = RT.cozumle(x.metin); const ad = dosyaAdi(h.meta.baslik);
    const secenek = (id, ikon, baslik, aciklama) => `<div class="secim" data-dis="${id}"><div class="kucuk-kapak" style="display:grid;place-items:center;font-size:30px;background:#0e1f4b">${ikon}</div><div><b>${baslik}</b><div style="color:var(--soluk);font-size:13px">${aciklama}</div></div></div>`;
    const p = pencere(`<h3>⬇ Dışa aktar: ${esc(h.meta.baslik)}</h3>
      ${secenek('txt', '📜', 'Senaryo (.txt)', 'Etiketli metin: sahneler, arka plan sesleri, müzik ve efektlerin yerleri içinde. Stüdyo\'ya geri yüklenir, düzenlenir.')}
      ${secenek('html', '🗂️', 'Sesli senaryo çizelgesi (.html)', 'Her repliğin zamanı, sahnesi, çalan arka plan sesleri ve efektleri tablo hâlinde. Yazdırılabilir.')}
      ${secenek('wav', '🎧', 'Ses dosyası (.wav)', 'Ahenk sesi + bütün arka plan sesleri ve efektler tek dosyada. Okul radyosu için.')}
      ${secenek('json', '📦', 'Bütün hikâyelerim (.json)', 'Kendi yazdığınız tüm hikâyeler tek dosyada; başka bilgisayara İçe aktar ile taşıyın.')}
      ${secenek('hepsi', '📚', 'Bütün hikâyeler (.json)', 'Hazır oyunlar dâhil hepsi tek dosyada.')}
      <div style="text-align:right;margin-top:10px"><button class="dugme kucuk" data-kapat>Kapat</button></div>`);
    p.kok.addEventListener('click', (e) => {
      const s = e.target.closest('[data-dis]'); if (!s) return;
      const t = s.dataset.dis;
      if (t === 'txt') indirDosya(new Blob([DisaAktar.senaryo(x.metin)], { type: 'text/plain;charset=utf-8' }), ad + '.txt');
      else if (t === 'html') indirDosya(new Blob([DisaAktar.cizelge(x.metin, ayar.hiz)], { type: 'text/html;charset=utf-8' }), ad + ' - ses cizelgesi.html');
      else if (t === 'json' || t === 'hepsi') {
        const d = hikayeler.filter((y) => !y.gecici && (t === 'hepsi' || y.kendi));
        if (!d.length) { tost('Henüz kendi hikâyeniz yok. Stüdyo\'da yazıp kaydedin.'); return; }
        indirDosya(new Blob([DisaAktar.paket(d)], { type: 'application/json' }), t === 'hepsi' ? 'radyo-tiyatro-tum-hikayeler.json' : 'radyo-tiyatro-hikayelerim.json');
      } else if (t === 'wav') { p.kapat(); wavAktar({ h }); return; }
      tost('İndirildi ✔');
    });
  }
  $('indir').addEventListener('click', () => {
    const x = bul(secili); if (!x) { tost('Önce bir oyun seçin.'); return; }
    disaAktarPenceresi(x);
  });

  // ---------- dalga çizimi ----------
  const dalgalar = [$('dalgaUst'), $('dalgaAlt')];
  const veri = new Uint8Array(128);
  let sonCizim = 0;
  function dalgaCiz(zaman) {
    if (ayar.hafif && zaman - sonCizim < 200) { requestAnimationFrame(dalgaCiz); return; }
    sonCizim = zaman;
    const caliyor = oyn.durum === 'caliyor' && oyn.analiz;
    if (caliyor) oyn.analiz.getByteFrequencyData(veri);
    dalgalar.forEach((cv, ci) => {
      if (!cv || !cv.offsetParent) return;
      const g = cv.getContext('2d'); const w = cv.width, h = cv.height; g.clearRect(0, 0, w, h);
      const n = 64; const bw = w / n;
      const grad = g.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#3fa9ff'); grad.addColorStop(0.5, '#9b5cff'); grad.addColorStop(1, '#ff4fd8');
      g.fillStyle = grad;
      for (let i = 0; i < n; i++) {
        const uzak = Math.abs(i - n / 2) / (n / 2);
        let v = 0.12 + 0.5 * Math.pow(Math.sin(i * 0.55 + zaman / 600 + ci) * 0.5 + 0.5, 2) * (1 - uzak * 0.6);
        if (caliyor) v = 0.08 + (veri[(i * 3 + 2) % 100] / 255) * (1.05 - uzak * 0.5);
        const bh = Math.max(3, v * h * 0.9);
        g.globalAlpha = 0.5 + 0.5 * (1 - uzak);
        g.fillRect(i * bw + bw * 0.25, (h - bh) / 2, bw * 0.5, bh);
      }
      g.globalAlpha = 1;
    });
    ilerlemeGuncelle();
    requestAnimationFrame(dalgaCiz);
  }

  // klavye: boşluk = oynat/duraklat
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); $('oynat').click(); }
  });

  // ---------- başlangıç ----------
  hikayeleriYukle();
  kategorileriCiz(); listeyiCiz(); dugmeDurum();
  sec(oku('secili', null) && bul(oku('secili')) ? oku('secili') : liste[0] || hikayeler[0].id);
  motorDurumu();
  requestAnimationFrame(dalgaCiz);
  // Ahenk'i arka planda hazırla (yerel sunucuda ve model varsa)
  // Ahenk'i arka planda hazırla: model klasördeyse ya da daha önce indirildiyse hemen açılır
  if (S.calisabilir() && ayar.motor !== 'tarayici' && ayar.motor !== 'okuma') {
    let indi = false; try { indi = localStorage.getItem('rt_ahenkIndi') === '1'; } catch (e) { /* */ }
    if (indi) S.ahenkBaslat().catch(() => {});
    else S.yerelModelVar().then((v) => { if (v) S.ahenkBaslat().catch(() => {}); });
  }
  // telefon ve tablette internetsiz açılış için hizmet çalışanı (GitHub Pages gibi https sitelerde)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').then(() => {
      // Ahenk'in çok çekirdekli çalışması için sayfa bir kez yeniden yüklenir (yalnızca ilk ziyarette)
      if (!window.crossOriginIsolated) {
        let yuklendi = false; try { yuklendi = sessionStorage.getItem('rt_coi') === '1'; } catch (e) { yuklendi = true; }
        const yenile = () => { if (yuklendi || oyn.durum !== 'durdu') return; try { sessionStorage.setItem('rt_coi', '1'); } catch (e) { return; } location.reload(); };
        if (navigator.serviceWorker.controller) yenile(); else navigator.serviceWorker.addEventListener('controllerchange', yenile);
      }
    }).catch((e) => console.warn('Hizmet çalışanı kaydedilemedi', e));
  }
  window.RT_UYGULAMA = { oyn, sec, sayfaAc };
})();
