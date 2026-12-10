/* Radyo Tiyatro — Hikâye dili ve oynatıcı
 *
 * HİKÂYE YAZIM KURALLARI (öğretmen için)
 *   # Başlık: Sherlock Holmes: Gizemli Vaka        ← üst bilgiler (# ile başlar)
 *   # Tür: Macera   # Kategoriler: Macera, Çocuk Oyunları   # Açıklama: ...   # Kapak: sherlock
 *   # Karakterler: SHERLOCK=kalin, WATSON=erkek, ELİF=cocuk   (ses tipleri aşağıda)
 *   [sahne: Victoria Garı | ortam: istasyon, yagmur | müzik: gerilim | yankı]   ← yeni sahne
 *   ANLATICI: Tren perona girdi. {tren_duduk}      ← konuşma; {..} içindeki efekt cümlenin o noktasında çalar
 *   SHERLOCK (telefon): Watson, duyuyor musun?     ← parantez: telefon, radyo, robot, yanki, fisilti
 *   {adim 6 cakil}                                 ← tek başına efekt: bitene kadar bekler
 *   {tren_gelis devam}                             ← "devam": beklemeden sonraki satıra geçer
 *   (2)                                            ← 2 saniye sessizlik
 * Ses tipleri: anlatici, kadin, erkek, kalin, cocuk, yasli, genc, robot, dev, peri
 */
(function () {
  'use strict';
  const SM = window.SesMotoru;

  const PROFIL = {
    anlatici: { ad: 'Anlatıcı', perde: 1.0, tempo: 0.97 },
    kadin: { ad: 'Kadın', perde: 1.07, tempo: 1.02 },
    genc: { ad: 'Genç', perde: 1.12, tempo: 1.06 },
    erkek: { ad: 'Erkek', perde: 0.84, tempo: 1.0 },
    kalin: { ad: 'Kalın erkek', perde: 0.76, tempo: 0.96 },
    cocuk: { ad: 'Çocuk', perde: 1.26, tempo: 1.04 },
    yasli: { ad: 'Yaşlı', perde: 0.9, tempo: 0.86 },
    robot: { ad: 'Robot', perde: 0.92, tempo: 0.95, isleme: 'robot' },
    dev: { ad: 'Dev', perde: 0.66, tempo: 0.86, isleme: 'yanki' },
    peri: { ad: 'Peri', perde: 1.38, tempo: 1.08, isleme: 'yanki' },
  };
  const PROFIL_ESANLAM = { 'anlatıcı': 'anlatici', 'kadın': 'kadin', 'genç': 'genc', 'kalın': 'kalin', 'çocuk': 'cocuk', 'yaşlı': 'yasli', 'erkek_kalin': 'kalin', 'erkek-kalin': 'kalin' };
  const SIRA = ['erkek', 'kadin', 'cocuk', 'kalin', 'genc', 'yasli'];
  const ISLEME = { telefon: 'telefon', radyo: 'radyo', telsiz: 'radyo', robot: 'robot', 'yankı': 'yanki', yanki: 'yanki', 'fısıltı': 'fisilti', fisilti: 'fisilti', 'mağara': 'magara', magara: 'magara' };
  const kucuk = (s) => String(s || '').trim().toLocaleLowerCase('tr');
  const sade = (s) => kucuk(s).replace(/[çğıöşüâî]/g, (h) => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i' }[h]));

  // {adim 6 cakil} -> {id, p}
  function efektEtiketi(icerik) {
    const parca = icerik.trim().split(/[\s,]+/).filter(Boolean);
    if (!parca.length) return null;
    const id = SM.efektBul(parca[0]);
    if (!id) return { hata: parca[0] };
    const p = {}; let devam = false;
    parca.slice(1).forEach((w) => {
      const s = sade(w);
      if (/^\d+(\.\d+)?$/.test(s)) p.n = Math.min(40, parseFloat(s));
      else if (s.includes('=')) { const [k, v] = s.split('='); p[k] = isNaN(+v) ? v : +v; }
      else if (['tas', 'cakil', 'tahta', 'kar'].includes(s)) p.zemin = s;
      else if (s === 'devam' || s === '&') devam = true;
      else if (s === 'uzak' || s === 'hafif') p.ses = 0.45;
      else if (s === 'yuksek' || s === 'guclu') p.ses = 1.3;
      else if (s === 'sol') p.pan = -0.8;
      else if (s === 'sag') p.pan = 0.8;
      else if (s === 'uzun') { p.uzun = true; p.sure = 10; }
      else if (s === 'kisa') p.sure = 2;
      else if (s === 'yaklas') p.yaklas = true;
    });
    return { id, p, devam };
  }

  function cozumle(metin) {
    const h = { meta: { baslik: 'Adsız Hikâye', tur: 'Macera', kategoriler: [], aciklama: '', kapak: '' }, karakterler: {}, adimlar: [], hatalar: [] };
    const sat = String(metin || '').replace(/\r/g, '').split('\n');
    let sahneVar = false;
    const karakterSes = (ad) => {
      const k = ad.toLocaleUpperCase('tr');
      if (!h.karakterler[k]) {
        const n = Object.keys(h.karakterler).length;
        h.karakterler[k] = { profil: /ANLATICI/.test(k) ? 'anlatici' : SIRA[n % SIRA.length], ad: ad };
      }
      return k;
    };
    sat.forEach((ham, no) => {
      const s = ham.trim();
      if (!s || s.startsWith('//')) return;
      let m;
      if ((m = s.match(/^#\s*([^:]+):\s*(.*)$/))) {
        const k = sade(m[1]).replace(/\s+/g, ''); const v = m[2].trim();
        if (k === 'baslik') h.meta.baslik = v;
        else if (k === 'tur') h.meta.tur = v;
        else if (k === 'aciklama') h.meta.aciklama = v;
        else if (k === 'kapak') h.meta.kapak = sade(v);
        else if (k === 'kategoriler' || k === 'kategori') h.meta.kategoriler = v.split(',').map((x) => x.trim()).filter(Boolean);
        else if (k === 'yazar') h.meta.yazar = v;
        else if (k === 'karakterler') {
          v.split(',').forEach((kv) => {
            const [ad, pr] = kv.split('=').map((x) => (x || '').trim());
            if (!ad) return;
            // ALİ=cocuk:1.2  → çocuk sesi, 1,2 kat hızlı (karakter başına konuşma hızı)
            const [p0, h0] = String(pr || '').split(':');
            let prf = sade(p0 || ''); prf = PROFIL_ESANLAM[prf] || prf;
            const hiz = Math.max(0.6, Math.min(1.6, parseFloat(String(h0 || '').replace(',', '.')) || 1));
            const key = ad.toLocaleUpperCase('tr');
            h.karakterler[key] = { profil: PROFIL[prf] ? prf : SIRA[Object.keys(h.karakterler).length % SIRA.length], ad, hiz };
          });
        }
        return;
      }
      if (s.startsWith('#')) return;
      if ((m = s.match(/^\[(.*)\]$/))) {
        const adim = { tip: 'sahne', ad: '', ortamlar: null, muzik: undefined, yanki: false, satir: no + 1 };
        m[1].split('|').forEach((p) => {
          const [k0, ...vv] = p.split(':'); const k = sade(k0); const v = vv.join(':').trim();
          if (!vv.length) { if (/yank|magara|salon/.test(k)) adim.yanki = k.includes('magara') ? 'magara' : 'yanki'; else if (k) adim.ad = k0.trim(); return; }
          if (k === 'sahne') adim.ad = v;
          else if (k === 'ortam' || k === 'ortamlar') {
            adim.ortamlar = v.split(',').map((x) => x.trim()).filter(Boolean).map((x) => { const id = SM.ortamBul(x); if (!id) h.hatalar.push(`Satır ${no + 1}: "${x}" diye bir ortam sesi yok`); return id; }).filter(Boolean);
          } else if (k === 'muzik') { const id = SM.ortamBul(v); adim.muzik = id && SM.ORTAM[id].muzik ? id : null; if (v && !adim.muzik && !/^(yok|-)$/.test(sade(v))) h.hatalar.push(`Satır ${no + 1}: "${v}" diye bir müzik yok (masal, gerilim, neseli, huzunlu)`); }
          else if (/yank|magara/.test(k)) adim.yanki = /magara/.test(k) ? 'magara' : 'yanki';
        });
        if (adim.ortamlar === null) adim.ortamlar = [];
        h.adimlar.push(adim); sahneVar = true;
        return;
      }
      if ((m = s.match(/^\(\s*(?:bekle\s*)?(\d+(?:[.,]\d+)?)\s*(?:sn|saniye)?\s*\)$/i))) {
        h.adimlar.push({ tip: 'bekle', sure: Math.min(20, parseFloat(m[1].replace(',', '.'))), satir: no + 1 });
        return;
      }
      // yalnızca efektlerden oluşan satır
      if (/^(\{[^}]*\}\s*)+$/.test(s)) {
        const etiketler = [...s.matchAll(/\{([^}]*)\}/g)];
        etiketler.forEach((e, i) => {
          const ef = efektEtiketi(e[1]);
          if (!ef) return;
          if (ef.hata) { h.hatalar.push(`Satır ${no + 1}: "${ef.hata}" diye bir efekt yok`); return; }
          h.adimlar.push({ tip: 'efekt', id: ef.id, p: ef.p, bekle: !ef.devam && i === etiketler.length - 1, satir: no + 1 });
        });
        return;
      }
      // konuşma
      let kisi = 'ANLATICI', isleme = null, govde = s;
      if ((m = s.match(/^([^:{}\[\]()]{1,28}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/)) && !/^\d/.test(m[1])) {
        kisi = m[1].trim(); govde = m[3];
        if (m[2]) isleme = ISLEME[kucuk(m[2])] || null;
      }
      const key = karakterSes(kisi);
      const efektler = []; let temiz = ''; let son = 0;
      govde.replace(/\{([^}]*)\}/g, (tum, ic, ofs) => {
        temiz += govde.slice(son, ofs); son = ofs + tum.length;
        const ef = efektEtiketi(ic);
        if (ef && !ef.hata) efektler.push({ id: ef.id, p: ef.p, konum: temiz.length });
        else if (ef && ef.hata) h.hatalar.push(`Satır ${no + 1}: "${ef.hata}" diye bir efekt yok`);
        return tum;
      });
      temiz += govde.slice(son);
      temiz = temiz.replace(/\s+/g, ' ').trim();
      efektler.forEach((e) => { e.oran = temiz.length ? Math.min(1, e.konum / temiz.length) : 0; });
      if (!temiz && efektler.length) { efektler.forEach((e) => h.adimlar.push({ tip: 'efekt', id: e.id, p: e.p, bekle: true, satir: no + 1 })); return; }
      if (temiz) h.adimlar.push({ tip: 'konusma', kisi: key, metin: temiz, efektler, isleme, satir: no + 1 });
    });
    if (!sahneVar) h.adimlar.unshift({ tip: 'sahne', ad: '', ortamlar: [], muzik: null, yanki: false });
    if (!h.meta.kategoriler.length) h.meta.kategoriler = [h.meta.tur];
    return h;
  }

  // ---------- süre tahmini ----------
  let olcuBaglami = null;
  const efektSureBellek = {};
  function efektSuresi(id, p) {
    const k = id + JSON.stringify(p || {});
    if (efektSureBellek[k]) return efektSureBellek[k];
    try {
      if (!olcuBaglami) olcuBaglami = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
      const g = olcuBaglami.createGain();
      const d = SM.efektCal(olcuBaglami, g, id, 0, Object.assign({}, p));
      efektSureBellek[k] = d;
      return d;
    } catch (e) { return 2; }
  }
  function profilAl(h, kisi) {
    const k = h.karakterler[kisi]; const p = PROFIL[(k && k.profil) || 'anlatici'] || PROFIL.anlatici;
    return k && k.hiz && k.hiz !== 1 ? Object.assign({}, p, { tempo: p.tempo * k.hiz }) : p;
  }
  function konusmaTahmini(adim, profil, genelHiz) { return (adim.metin.length * 0.065) / (profil.tempo * genelHiz) + 0.4; }
  function adimSuresi(h, a, genelHiz, gercek) {
    if (a.tip === 'sahne') return 0.8;
    if (a.tip === 'bekle') return a.sure;
    if (a.tip === 'efekt') return a.bekle ? efektSuresi(a.id, a.p) : 0.1;
    if (a.tip === 'konusma') return (gercek && gercek(a)) || konusmaTahmini(a, profilAl(h, a.kisi), genelHiz);
    return 0;
  }
  function toplamSure(h, genelHiz) { return h.adimlar.reduce((t, a) => t + adimSuresi(h, a, genelHiz || 1), 0); }

  // ---------- canlı oynatıcı ----------
  class Oynatici {
    constructor() {
      this.olay = {}; this.oturum = 0; this.ayar = { motor: 'otomatik', hiz: 1, efektSes: 0.9, ortamSes: 0.6, muzikSes: 0.45, konusmaSes: 1, kisma: 0.35 };
      this.ortamlar = {}; this.muzik = null; this.durum = 'durdu'; this.i = 0; this.h = null; this.sureler = [];
    }
    on(ad, f) { (this.olay[ad] = this.olay[ad] || []).push(f); }
    yay(ad, v) { (this.olay[ad] || []).forEach((f) => { try { f(v); } catch (e) { console.error(e); } }); }

    baglam() {
      if (this.c) return this.c;
      const C = window.AudioContext || window.webkitAudioContext;
      // 'playback': daha büyük ses tamponu. Telefonlarda işlemci yoğunken cızırtıyı (ses kesilmesini) önler.
      let c;
      try { c = new C({ latencyHint: 'playback' }); } catch (e) { c = new C(); }
      this.c = c;
      this.ana = c.createGain(); this.ana.gain.value = 0.9;
      const komp = c.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 4;
      this.analiz = c.createAnalyser(); this.analiz.fftSize = 256;
      this.ana.connect(komp); komp.connect(this.analiz); this.analiz.connect(c.destination);
      this.ortamBus = c.createGain(); this.ortamBus.gain.value = this.ayar.ortamSes; this.ortamBus.connect(this.ana);
      this.muzikBus = c.createGain(); this.muzikBus.gain.value = this.ayar.muzikSes; this.muzikBus.connect(this.ana);
      this.efektBus = c.createGain(); this.efektBus.gain.value = this.ayar.efektSes; this.efektBus.connect(this.ana);
      this.sesBus = c.createGain(); this.sesBus.gain.value = this.ayar.konusmaSes; this.sesBus.connect(this.ana);
      // yankı yalnızca gerektiğinde kurulur (telefonda işlemciyi boşuna yormasın)
      Object.defineProperty(this, 'yankiGiris', { configurable: true, get: () => { const y = SM.sesIsleme(c, this.sesBus, 'salon'); Object.defineProperty(this, 'yankiGiris', { value: y }); return y; } });
      SM.kayitlariYukle(c);
      // ortam seslerinin rastgele olaylarını önceden planla
      setInterval(() => {
        if (c.state !== 'running') return;
        const kadar = c.currentTime + 1.2;
        Object.values(this.ortamlar).forEach((o) => o.planla(kadar));
        if (this.muzik) this.muzik.planla(kadar);
        if (this.onizleme) this.onizleme.planla(kadar);
      }, 200);
      return c;
    }
    sesDuzeyi(ad, v) {
      this.ayar[ad] = v;
      if (!this.c) return;
      const t = this.c.currentTime;
      if (ad === 'ortamSes') this.ortamBus.gain.setTargetAtTime(this.kisik ? v * this.ayar.kisma : v, t, 0.1);
      if (ad === 'muzikSes') this.muzikBus.gain.setTargetAtTime(this.kisik ? v * 0.45 : v, t, 0.1);
      if (ad === 'efektSes') this.efektBus.gain.setTargetAtTime(v, t, 0.1);
      if (ad === 'konusmaSes') this.sesBus.gain.setTargetAtTime(v, t, 0.1);
      if (ad === 'ana') this.ana.gain.setTargetAtTime(v, t, 0.05);
    }

    motor() {
      const m = this.ayar.motor;
      if (m === 'ahenk') return 'ahenk';
      if (m === 'tarayici') return window.Seslendirme.tarayiciVar() ? 'tarayici' : 'okuma';
      if (m === 'okuma') return 'okuma';
      // otomatik: Ahenk çalışabiliyorsa Ahenk, değilse tarayıcı sesi, o da yoksa okuma
      const S = window.Seslendirme;
      if (S.calisabilir() && S.A.durum !== 'hata') return 'ahenk';
      return S.tarayiciVar() ? 'tarayici' : 'okuma';
    }

    yukle(h) {
      this.durdur();
      this.h = h; this.i = 0;
      this.sureler = h.adimlar.map((a) => adimSuresi(h, a, this.ayar.hiz));
      this.yay('yuklendi', h);
      this.sureleriGuncelle();
    }
    async sureleriGuncelle() {
      // önbellekteki gerçek seslendirme sürelerini kullan
      const h = this.h; if (!h || this.motor() !== 'ahenk') return;
      for (let i = 0; i < h.adimlar.length; i++) {
        const a = h.adimlar[i]; if (a.tip !== 'konusma') continue;
        const pr = profilAl(h, a.kisi); const hiz = (pr.tempo * this.ayar.hiz) / pr.perde;
        if (await window.Seslendirme.hazirMi(a.metin, hiz)) {
          const s = await window.Seslendirme.uret(a.metin, hiz);
          if (this.h !== h) return;
          this.sureler[i] = s.veri.length / s.sr / pr.perde + 0.35;
        }
      }
      this.yay('sure', this.toplam());
    }
    toplam() { return this.sureler.reduce((a, b) => a + b, 0); }
    konum() {
      let t = 0; for (let k = 0; k < this.i && k < this.sureler.length; k++) t += this.sureler[k];
      if (this.adimBas != null && this.c) t += Math.min(this.sureler[this.i] || 0, Math.max(0, this.c.currentTime - this.adimBas));
      return t;
    }
    konumaGit(sn) {
      if (!this.h) return;
      let t = 0, k = 0;
      for (; k < this.sureler.length; k++) { if (t + this.sureler[k] > sn) break; t += this.sureler[k]; }
      // konuşmanın ortasına denk geldiyse o konuşmanın başından başla
      this.oynat(Math.min(k, this.h.adimlar.length - 1));
    }

    async oynat(baslangic) {
      if (!this.h) return;
      const c = this.baglam();
      if (c.state === 'suspended') await c.resume();
      if (window.speechSynthesis) speechSynthesis.cancel();
      const oturum = ++this.oturum;
      this.sesiKes();
      this.i = baslangic == null ? 0 : baslangic;
      this.durum = 'caliyor'; this.yay('durum', this.durum);
      // başlangıç noktasındaki sahneyi bul ve kur
      let sahne = null;
      for (let k = this.i; k >= 0; k--) if (this.h.adimlar[k] && this.h.adimlar[k].tip === 'sahne') { sahne = this.h.adimlar[k]; break; }
      if (sahne) this.sahneKur(sahne, true);
      if (this.motor() === 'ahenk') window.Seslendirme.ahenkBaslat().catch(() => {});
      for (; this.i < this.h.adimlar.length; this.i++) {
        if (oturum !== this.oturum) return;
        const a = this.h.adimlar[this.i];
        this.adimBas = c.currentTime;
        this.yay('adim', { i: this.i, a });
        try {
          if (a.tip === 'sahne') { if (a !== sahne) this.sahneKur(a); await this.bekle(0.8, oturum); }
          else if (a.tip === 'bekle') await this.bekle(a.sure, oturum);
          else if (a.tip === 'efekt') {
            const d = SM.efektCal(c, this.efektBus, a.id, c.currentTime + 0.05, Object.assign({}, a.p));
            this.yay('efekt', { id: a.id, sure: d });
            await this.bekle(a.bekle ? d : 0.1, oturum);
          } else if (a.tip === 'konusma') await this.konus(a, oturum);
        } catch (e) { console.error(e); this.yay('uyari', e.message || String(e)); }
      }
      if (oturum !== this.oturum) return;
      this.adimBas = null;
      this.ortamlariKapat(2.5);
      this.durum = 'durdu'; this.yay('durum', this.durum); this.yay('bitti');
    }

    sahneKur(a, ani) {
      const c = this.c; const t = c.currentTime + 0.05;
      const yeni = new Set(a.ortamlar || []);
      Object.keys(this.ortamlar).forEach((id) => { if (!yeni.has(id)) { this.ortamlar[id].durdur(t, ani ? 0.3 : 2); delete this.ortamlar[id]; } });
      yeni.forEach((id) => { if (!this.ortamlar[id]) { const o = SM.ortamBaslat(c, this.ortamBus, id, t); if (o) this.ortamlar[id] = o; } });
      if (a.muzik !== undefined) {
        if (this.muzik && this.muzik.id !== a.muzik) { this.muzik.durdur(t, 2); this.muzik = null; }
        if (a.muzik && !this.muzik) this.muzik = SM.ortamBaslat(c, this.muzikBus, a.muzik, t);
      }
      this.yanki = a.yanki;
      this.yay('sahne', { ad: a.ad, ortamlar: [...yeni], muzik: this.muzik && this.muzik.id });
    }
    ortamlariKapat(sure) {
      if (!this.c) return;
      const t = this.c.currentTime;
      Object.values(this.ortamlar).forEach((o) => o.durdur(t, sure)); this.ortamlar = {};
      if (this.muzik) { this.muzik.durdur(t, sure); this.muzik = null; }
      this.yay('sahne', { ad: '', ortamlar: [], muzik: null });
    }
    sesiKes() {
      if (this.kaynak) { try { this.kaynak.stop(); } catch (e) { /* */ } this.kaynak = null; }
      if (window.speechSynthesis) speechSynthesis.cancel();
      if (this.c) { this.ortamBus.gain.cancelScheduledValues(this.c.currentTime); this.ortamBus.gain.setTargetAtTime(this.ayar.ortamSes, this.c.currentTime, 0.1); }
    }

    // bağlam saatiyle bekler: duraklatınca saat de durur
    bekle(sn, oturum) {
      const c = this.c; const hedef = c.currentTime + sn;
      return new Promise((res) => {
        let uyari = 0;
        const kontrol = () => {
          if (oturum !== this.oturum || c.currentTime >= hedef - 0.02) return res();
          // telefon sesi kendiliğinden askıya aldıysa (bildirim, ekran kilidi, başka uygulama) saat durur: yeniden başlat
          if (c.state !== 'running' && this.durum === 'caliyor') {
            c.resume().catch(() => {});
            if (++uyari === 25) this.yay('askida');
          } else uyari = 0;
          setTimeout(kontrol, 40);
        };
        kontrol();
      });
    }
    kis(t, acik) {
      this.kisik = acik;
      const g = this.ortamBus.gain; const hedef = acik ? this.ayar.ortamSes * this.ayar.kisma : this.ayar.ortamSes;
      g.cancelScheduledValues(t); g.setTargetAtTime(hedef, t, acik ? 0.12 : 0.5);
      const m = this.muzikBus.gain; m.cancelScheduledValues(t); m.setTargetAtTime(acik ? this.ayar.muzikSes * 0.45 : this.ayar.muzikSes, t, acik ? 0.12 : 0.6);
    }

    async konus(a, oturum) {
      const c = this.c; const h = this.h; const pr = profilAl(h, a.kisi);
      const isleme = a.isleme || pr.isleme || (this.yanki ? this.yanki : null);
      const motor = this.motor();
      this.yay('konusma', { kisi: h.karakterler[a.kisi] ? h.karakterler[a.kisi].ad : a.kisi, metin: a.metin, profil: pr, durum: 'hazirlaniyor' });
      if (motor === 'ahenk') {
        const hiz = (pr.tempo * this.ayar.hiz) / pr.perde;
        let s;
        try {
          s = await window.Seslendirme.uret(a.metin, hiz);
        } catch (e) {
          // Ahenk açılamadı. "Ahenk" seçiliyse tarayıcı sesine geçme: alt yazıyla devam et ve nedenini göster.
          if (this.ayar.motor === 'ahenk') {
            this.yay('uyari', 'Ahenk açılamadı: ' + (window.Seslendirme.A.mesaj || e.message));
            return this.konusYedek(a, pr, isleme, oturum, 'okuma');
          }
          this.yay('uyari', 'Ahenk kullanılamadı, tarayıcı sesine geçildi.');
          return this.konusYedek(a, pr, isleme, oturum, window.Seslendirme.tarayiciVar() ? 'tarayici' : 'okuma');
        }
        if (oturum !== this.oturum) return;
        this.onceden(oturum);
        const buf = c.createBuffer(1, s.veri.length, s.sr); buf.copyToChannel(s.veri, 0);
        const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = pr.perde;
        const hedef = isleme === 'yanki' || isleme === 'magara' ? this.yankiGiris : this.sesBus;
        let giris = hedef;
        if (isleme && isleme !== 'yanki' && isleme !== 'magara') giris = SM.sesIsleme(c, this.sesBus, isleme, c.currentTime);
        src.connect(giris);
        const t0 = c.currentTime + 0.05; const sure = buf.duration / pr.perde;
        this.adimBas = t0; this.sureler[this.i] = sure + 0.35;
        this.kis(t0, true); src.start(t0); this.kaynak = src;
        a.efektler.forEach((e) => { const d = SM.efektCal(c, this.efektBus, e.id, t0 + sure * e.oran, Object.assign({}, e.p)); this.yay('efekt', { id: e.id, sure: d, gecikme: sure * e.oran }); });
        this.yay('konusma', { kisi: h.karakterler[a.kisi] ? h.karakterler[a.kisi].ad : a.kisi, metin: a.metin, profil: pr, durum: 'konusuyor', sure });
        await this.bekle(sure, oturum);
        if (oturum !== this.oturum) return;
        this.kis(c.currentTime, false); this.kaynak = null;
        await this.bekle(0.35, oturum);
        return;
      }
      return this.konusYedek(a, pr, isleme, oturum, motor);
    }

    async konusYedek(a, pr, isleme, oturum, motor) {
      const c = this.c; const h = this.h;
      const tah = konusmaTahmini(a, pr, this.ayar.hiz);
      const t0 = c.currentTime + 0.05;
      this.adimBas = t0;
      this.kis(t0, true);
      a.efektler.forEach((e) => { const d = SM.efektCal(c, this.efektBus, e.id, t0 + tah * e.oran, Object.assign({}, e.p)); this.yay('efekt', { id: e.id, sure: d, gecikme: tah * e.oran }); });
      this.yay('konusma', { kisi: h.karakterler[a.kisi] ? h.karakterler[a.kisi].ad : a.kisi, metin: a.metin, profil: pr, durum: 'konusuyor', sure: tah, okuma: motor === 'okuma' });
      if (motor === 'tarayici') {
        const kisiler = Object.keys(h.karakterler);
        await window.Seslendirme.tarayiciKonus(a.metin, { perde: pr.perde, tempo: pr.tempo * this.ayar.hiz, sesNo: Math.max(0, kisiler.indexOf(a.kisi)), ses: this.ayar.konusmaSes });
        // duraklatıldıysa devam edene kadar bekle
        while (oturum === this.oturum && this.durum === 'duraklatildi') await new Promise((r) => setTimeout(r, 100));
      } else {
        await this.bekle(tah, oturum);
      }
      if (oturum !== this.oturum) return;
      this.kis(c.currentTime, false);
      await this.bekle(0.3, oturum);
    }

    // sıradaki birkaç repliği arka planda hazırla
    onceden(oturum) {
      const h = this.h; let sayi = 0;
      for (let k = this.i + 1; k < h.adimlar.length && sayi < 6; k++) {
        const a = h.adimlar[k]; if (a.tip !== 'konusma') continue;
        const pr = profilAl(h, a.kisi); sayi++;
        window.Seslendirme.uret(a.metin, (pr.tempo * this.ayar.hiz) / pr.perde).catch(() => {});
      }
    }

    async duraklat() {
      if (this.durum !== 'caliyor') return;
      this.durum = 'duraklatildi'; this.yay('durum', this.durum);
      if (window.speechSynthesis) speechSynthesis.pause();
      await this.c.suspend();
    }
    async devam() {
      if (this.durum !== 'duraklatildi') return;
      this.durum = 'caliyor'; this.yay('durum', this.durum);
      await this.c.resume();
      if (window.speechSynthesis) speechSynthesis.resume();
    }
    durdur() {
      this.oturum++;
      this.sesiKes();
      this.ortamlariKapat(0.5);
      this.adimBas = null; this.i = 0;
      if (this.c && this.c.state === 'suspended') this.c.resume();
      if (this.durum !== 'durdu') { this.durum = 'durdu'; this.yay('durum', this.durum); }
    }

    // Ses Atölyesi: tek efekt ya da ortam dinleme
    async efektDinle(id) {
      const c = this.baglam(); if (c.state === 'suspended') await c.resume();
      return SM.efektCal(c, this.efektBus, id, c.currentTime + 0.05, {});
    }
    async ortamDinle(id) {
      const c = this.baglam(); if (c.state === 'suspended') await c.resume();
      if (this.onizleme) { const ayni = this.onizleme.id === id; this.onizleme.durdur(c.currentTime, 0.6); this.onizleme = null; if (ayni) return false; }
      const bus = SM.ORTAM[id].muzik ? this.muzikBus : this.ortamBus;
      this.onizleme = SM.ortamBaslat(c, bus, id, c.currentTime + 0.05);
      return true;
    }
    onizlemeKapat() { if (this.onizleme && this.c) { this.onizleme.durdur(this.c.currentTime, 0.5); this.onizleme = null; } }
  }

  // ---------- dışa aktarma (WAV) ----------
  // Bütün replikler Ahenk ile hazırlanmış olmalı. ilerleme(oran, yazi)
  async function disaAktar(h, ayar, ilerleme) {
    const S = window.Seslendirme;
    const konusmalar = h.adimlar.filter((a) => a.tip === 'konusma');
    const sesler = new Map();
    for (let k = 0; k < konusmalar.length; k++) {
      const a = konusmalar[k]; const pr = profilAl(h, a.kisi);
      ilerleme(k / konusmalar.length * 0.6, `Seslendiriliyor: ${k + 1} / ${konusmalar.length}`);
      sesler.set(a, await S.uret(a.metin, (pr.tempo * ayar.hiz) / pr.perde));
    }
    // zaman çizelgesi
    let t = 0.5; const plan = []; let sahne = null; const sahneler = []; const konusAralik = [];
    h.adimlar.forEach((a) => {
      if (a.tip === 'sahne') { if (sahne) sahne.bitis = t; sahne = { a, bas: t, bitis: null }; sahneler.push(sahne); t += 0.8; }
      else if (a.tip === 'bekle') t += a.sure;
      else if (a.tip === 'efekt') { plan.push({ tip: 'efekt', t, a }); t += a.bekle ? efektSuresi(a.id, a.p) : 0.1; }
      else if (a.tip === 'konusma') {
        const s = sesler.get(a); const pr = profilAl(h, a.kisi); const sure = s.veri.length / s.sr / pr.perde;
        plan.push({ tip: 'konusma', t, a, s, pr, sure, yanki: sahne && sahne.a.yanki }); konusAralik.push([t, t + sure]); t += sure + 0.35;
      }
    });
    if (sahne) sahne.bitis = t;
    const toplam = t + 3;
    if (toplam > 30 * 60) throw new Error('Hikâye 30 dakikadan uzun; dışa aktarma için çok büyük.');
    const sr = 44100;
    const c = new OfflineAudioContext(2, Math.ceil(toplam * sr), sr);
    const ana = c.createGain(); ana.gain.value = 0.9;
    const komp = c.createDynamicsCompressor(); komp.threshold.value = -14; komp.ratio.value = 4;
    ana.connect(komp); komp.connect(c.destination);
    const ortamBus = c.createGain(); ortamBus.gain.value = ayar.ortamSes; ortamBus.connect(ana);
    const muzikBus = c.createGain(); muzikBus.gain.value = ayar.muzikSes; muzikBus.connect(ana);
    const efektBus = c.createGain(); efektBus.gain.value = ayar.efektSes; efektBus.connect(ana);
    const sesBus = c.createGain(); sesBus.gain.value = ayar.konusmaSes; sesBus.connect(ana);
    const yankiGiris = SM.sesIsleme(c, sesBus, 'salon');
    // kısma (ducking)
    konusAralik.forEach(([b, s]) => {
      ortamBus.gain.setTargetAtTime(ayar.ortamSes * ayar.kisma, b, 0.12); ortamBus.gain.setTargetAtTime(ayar.ortamSes, s, 0.5);
      muzikBus.gain.setTargetAtTime(ayar.muzikSes * 0.45, b, 0.12); muzikBus.gain.setTargetAtTime(ayar.muzikSes, s, 0.6);
    });
    // ortamlar: art arda sahnelerde aynı ortam kesilmeden sürer
    const acik = {}; let muzik = null;
    sahneler.forEach((sh) => {
      const yeni = new Set(sh.a.ortamlar || []);
      Object.keys(acik).forEach((id) => { if (!yeni.has(id)) { acik[id].planla(sh.bas + 2); acik[id].durdur(sh.bas, 2); delete acik[id]; } });
      yeni.forEach((id) => { if (!acik[id]) { const o = SM.ortamBaslat(c, ortamBus, id, sh.bas); if (o) acik[id] = o; } });
      Object.values(acik).forEach((o) => o.planla(sh.bitis));
      if (sh.a.muzik !== undefined) {
        if (muzik && muzik.id !== sh.a.muzik) { muzik.planla(sh.bas + 2); muzik.durdur(sh.bas, 2); muzik = null; }
        if (sh.a.muzik && !muzik) muzik = SM.ortamBaslat(c, muzikBus, sh.a.muzik, sh.bas);
      }
      if (muzik) muzik.planla(sh.bitis);
    });
    Object.values(acik).forEach((o) => { o.planla(t + 2.5); o.durdur(t, 2.5); });
    if (muzik) { muzik.planla(t + 2.5); muzik.durdur(t, 2.5); }
    plan.forEach((p) => {
      if (p.tip === 'efekt') SM.efektCal(c, efektBus, p.a.id, p.t, Object.assign({}, p.a.p));
      else {
        const buf = c.createBuffer(1, p.s.veri.length, p.s.sr); buf.copyToChannel(p.s.veri, 0);
        const src = c.createBufferSource(); src.buffer = buf; src.playbackRate.value = p.pr.perde;
        const isleme = p.a.isleme || p.pr.isleme || p.yanki || null;
        let giris = sesBus;
        if (isleme === 'yanki' || isleme === 'magara') giris = yankiGiris; else if (isleme) giris = SM.sesIsleme(c, sesBus, isleme, p.t);
        src.connect(giris); src.start(p.t);
        p.a.efektler.forEach((e) => SM.efektCal(c, efektBus, e.id, p.t + p.sure * e.oran, Object.assign({}, e.p)));
      }
    });
    ilerleme(0.65, 'Sesler karıştırılıyor…');
    const sonuc = await c.startRendering();
    ilerleme(0.95, 'WAV dosyası hazırlanıyor…');
    return wavYap(sonuc);
  }

  function wavYap(buf) {
    const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
    const veri = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const yaz = (o, s) => { for (let i = 0; i < s.length; i++) veri.setUint8(o + i, s.charCodeAt(i)); };
    yaz(0, 'RIFF'); veri.setUint32(4, 36 + n * ch * 2, true); yaz(8, 'WAVE'); yaz(12, 'fmt ');
    veri.setUint32(16, 16, true); veri.setUint16(20, 1, true); veri.setUint16(22, ch, true); veri.setUint32(24, sr, true);
    veri.setUint32(28, sr * ch * 2, true); veri.setUint16(32, ch * 2, true); veri.setUint16(34, 16, true); yaz(36, 'data'); veri.setUint32(40, n * ch * 2, true);
    const kanallar = []; for (let k = 0; k < ch; k++) kanallar.push(buf.getChannelData(k));
    let o = 44;
    for (let i = 0; i < n; i++) for (let k = 0; k < ch; k++) { const s = Math.max(-1, Math.min(1, kanallar[k][i])); veri.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return new Blob([veri], { type: 'audio/wav' });
  }

  // Ses kullanım çizelgesi: her adımın tahmini başlangıç zamanı, sahnesi, açık ortam sesleri ve efektleri
  function zamanCizelgesi(h, genelHiz) {
    let t = 0; let sahne = null; let ortamlar = []; let muzik = null; const satirlar = [];
    h.adimlar.forEach((a) => {
      const d = adimSuresi(h, a, genelHiz || 1);
      if (a.tip === 'sahne') { sahne = a.ad || sahne; ortamlar = a.ortamlar || []; if (a.muzik !== undefined) muzik = a.muzik; satirlar.push({ t, tip: 'sahne', sahne, ortamlar: ortamlar.slice(), muzik, yanki: a.yanki, satir: a.satir }); }
      else if (a.tip === 'konusma') {
        const k = h.karakterler[a.kisi];
        satirlar.push({ t, tip: 'konusma', sahne, kisi: k ? k.ad : a.kisi, profil: k ? k.profil : 'anlatici', isleme: a.isleme, metin: a.metin, efektler: a.efektler.map((e) => ({ id: e.id, p: e.p, t: t + d * e.oran })), sure: d, satir: a.satir });
      } else if (a.tip === 'efekt') satirlar.push({ t, tip: 'efekt', sahne, id: a.id, p: a.p, bekle: a.bekle, sure: d, satir: a.satir });
      else if (a.tip === 'bekle') satirlar.push({ t, tip: 'bekle', sahne, sure: a.sure, satir: a.satir });
      t += d;
    });
    return { satirlar, toplam: t };
  }

  window.RadyoTiyatro = { cozumle, Oynatici, PROFIL, toplamSure, disaAktar, efektSuresi, zamanCizelgesi, profilAl };
})();
