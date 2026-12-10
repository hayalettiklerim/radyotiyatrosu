/* Radyo Tiyatro — Otomatik ses ekleme
 * Düz yazılmış bir hikâyeyi okur; yer, hava, ruh hâli ve olaylara bakarak sahne, ortam sesi, müzik ve efekt
 * etiketlerini kendisi ekler. Önceden yazılmış etiketlere dokunmaz. Sonuç her zaman Stüdyo'da düzeltilebilir.
 *   OtoSes.uygula(metin) -> { metin, rapor: {sahne, efekt, karakter, ortamlar: [...]} }
 */
(function () {
  'use strict';
  const H = '[a-zçğıöşüâîû]';
  // kelimenin başında eşleşen kök (Türkçe ekler serbest)
  const k = (kok) => new RegExp('(?<!' + H + ')(?:' + kok + ')' + H + '*', 'giu');

  // ---------- yerler ve hava (ortam sesleri) ----------
  const ORTAMLAR = [
    { id: 'istasyon', ad: 'İstasyon', re: k('istasyon|gar(?:a|da|dan|ın)?(?!' + H + ')|peron|bilet gişe|garda') },
    { id: 'tren_ici', ad: 'Tren yolculuğu', re: k('trende|tren yolculu|kompartıman|vagon') },
    { id: 'uzay', ad: 'Uzay', re: k('uzay|gezegen|astronot|uzay gemi|yörünge') },
    { id: 'deniz', ad: 'Deniz kıyısı', re: k('deniz|sahil|kıyı|iskele|plaj|liman|koy(?:da|a)') },
    { id: 'orman', ad: 'Orman', re: k('orman|ağaçlar|çayır|bahçe|park(?:ta|a|ın)|köy(?:de|e|ün)|tarla|yayla') },
    { id: 'sehir', ad: 'Şehir', re: k('cadde|trafik|şehrin|şehir merkez|otobüs|bulvar|kavşak') },
    { id: 'kalabalik', ad: 'Kalabalık', re: k('kalabalık|pazar(?:da|a|ın)|meydan|çarşı|tören|kantin|teneffüs|bayram yeri|lunapark') },
    { id: 'firtina', ad: 'Fırtına', re: k('fırtına|şimşek|gök gürle|sağanak|bora') },
    { id: 'yagmur', ad: 'Yağmur', re: k('yağmur') },
    { id: 'ruzgar', ad: 'Rüzgâr', re: k('rüzgâr|rüzgar|poyraz|lodos|esiyordu|uğulda') },
    { id: 'gece', ad: 'Gece', re: k('gece(?:ydi|nin|yarısı| oldu)|yıldızlar|ay ışığı|karanlık çök|cırcır') },
    { id: 'ates', ad: 'Şömine', re: k('şömine|kamp ateşi|ateşin başı|soba(?:nın|da)') },
    { id: 'saat', ad: 'Ev içi', re: k('odasında|odaya gir|salonda|mutfakta|evin içi|evde(?!n)|eve (?:gir|döndü|vardı)') },
  ];
  // birbirini dışlayan yer grupları: yeni yer eskisinin yerine geçer; hava eklenir
  const YER = new Set(['istasyon', 'tren_ici', 'uzay', 'deniz', 'orman', 'sehir', 'kalabalik', 'saat', 'ates']);
  const HAVA = new Set(['firtina', 'yagmur', 'ruzgar', 'gece']);
  const IC = new Set(['saat', 'ates', 'tren_ici', 'uzay']);

  // ---------- ruh hâli (müzik) ----------
  const MUZIK = [
    { id: 'masal', re: k('evvel zaman|bir varmış|peri|sihir|büyü(?:lü|cü|yle|yü)|prenses|padişah|kral(?:ın|ı|iyet)?(?!' + H + ')|masal') },
    { id: 'gerilim', re: k('kork|gizem|tehlike|ürper|şüphe|hırsız|dedektif|esrarengiz|tedirgin|kaybol') },
    { id: 'huzunlu', re: k('üzgün|ağla|hüzün|gözyaş|özle|veda|yalnız|kırgın|küs') },
    { id: 'neseli', re: k('neşe|mutlu|kahkaha|şenlik|kutla|sevin|eğlen|bayram') },
  ];

  // ---------- olaylar (efektler) ----------
  const EFEKTLER = [
    { id: 'kapi_vur', re: k('kapı(?:yı)? (?:çal|vur)|tık tık|kapıya vur') },
    { id: 'kapi_ac', re: k('kapı(?:yı)? (?:aç|ara)|kapı gıcırda|kapı açıl') },
    { id: 'kapi_kapan', re: k('kapı(?:yı)? (?:kapa|çarp)|kapı kapan') },
    { id: 'kosu', re: k('koş(?:tu|uyor|arak|maya|tular|un)'), p: 'n=8' },
    { id: 'adim', re: k('yürü(?:dü|yor|meye|yerek|düler)|adım at|ayak ses|adımlarla'), p: 'n=6' },
    { id: 'telefon', re: k('telefon(?:u)? çal') },
    { id: 'okul_zili', re: k('(?:okul |teneffüs )?zil(?:i)? çal|zil sesi') },
    { id: 'korna', re: k('korna') },
    { id: 'fren', re: k('fren') },
    { id: 'araba', re: k('araba(?:lar)? geç|otomobil|arabası geç') },
    { id: 'bisiklet_zili', re: k('bisiklet') },
    { id: 'tren_gelis', re: k('tren(?:i)? (?:gel|yaklaş|perona|istasyona gir)'), p: 'devam' },
    { id: 'tren_duduk', re: k('düdü|tren kalk|tren hareket') },
    { id: 'vapur', re: k('vapur|gemi düdü') },
    { id: 'anons', re: k('anons') },
    { id: 'nal', re: k('at arabası|atlı|dörtnala|atına bin|atını sür|nal ses') },
    { id: 'gok_gurultusu', re: k('gök gürle|şimşek çak|gökyüzü gürle') },
    { id: 'esinti', re: k('rüzgâr es|rüzgar es|esinti|sert bir rüzgâr|sert bir rüzgar') },
    { id: 'dalga', re: k('dalga') },
    { id: 'damla', re: k('damla') },
    { id: 'kus', re: k('kuş(?:lar)?(?: öt| cıvıl| şakı)|cıvıl|şakıy') },
    { id: 'marti', re: k('martı') },
    { id: 'baykus', re: k('baykuş') },
    { id: 'kopek', re: k('havla|köpek (?:hırla|kuduz|saldır)') },
    { id: 'kedi', re: k('miyav') },
    { id: 'alkis', re: k('alkış') },
    { id: 'tezahurat', re: k('tezahürat|sevinç çığlık|coşkuyla bağır|hep bir ağızdan') },
    { id: 'kalp', re: k('kalbi (?:hızla |küt küt )?çarp|yüreği ağzına|kalbi duracak') },
    { id: 'nefes', re: k('derin bir nefes|iç çek|nefesini tut') },
    { id: 'cam', re: k('cam kırıl|vazo kırıl|kırıldı|tuzla buz') },
    { id: 'dusme', re: k('yere düş|düştü|gümbürde|yuvarlandı') },
    { id: 'kibrit', re: k('kibrit') },
    { id: 'kagit', re: k('kağıt|kâğıt|mektubu aç|zarfı aç|sayfa(?:yı|ları)? çevir|gazete') },
    { id: 'saat_tik', re: k('tik tak|saatin tıkırtı|saat tıkırda') },
    { id: 'can', re: k('çan|saat kulesi') },
    { id: 'roket', re: k('roket|fırlatıl|motorlar ateşlen|havalandı') },
    { id: 'bip', re: k('bip|sinyal|telsiz') },
    { id: 'alarm', re: k('alarm|siren') },
    { id: 'sihir', re: k('sihir|büyü yap|değnek|pırıl pırıl|sihirli') },
    { id: 'top_atisi', re: k('top atış|top sesi') },
    { id: 'fanfar', re: k('bando|fanfar|marş çal') },
  ];

  const KONUSMA_FIIL = '(?:dedi|diye sordu|sordu|bağırdı|fısıldadı|seslendi|cevap verdi|yanıtladı|diye bağırdı|diye fısıldadı|dedi gülerek|söyledi|haykırdı|mırıldandı)';
  const PROFIL_IPUCU = [
    [/dede|amca|nine|ihtiyar|yaşlı|bilge|teyze|hoca/i, 'yasli'],
    [/robot|bilgisayar/i, 'robot'],
    [/dev(?![a-zçğıöşü])/i, 'dev'],
    [/peri/i, 'peri'],
    [/anne|kız(?![a-zçğıöşü])|kadın|hanım|abla|kraliçe|prenses|öğretmen/i, 'kadin'],
    [/baba|kral|kaptan|komutan|polis|bekçi|kondüktör|dedektif|bey(?![a-zçğıöşü])|usta/i, 'kalin'],
    [/çocuk|küçük|bebek/i, 'cocuk'],
  ];
  const SIRA = ['cocuk', 'genc', 'erkek', 'kadin', 'kalin'];

  function cumlelereBol(par) {
    // tırnak içindeki konuşmayı bölmeden cümlelere ayır
    const parca = par.match(/[^.!?…]+(?:[.!?…]+["”»']?|$)/g) || [par];
    const sonuc = []; let birikim = '';
    parca.forEach((p) => {
      birikim += p;
      const acik = (birikim.match(/["“”]/g) || []).length % 2 === 1;
      if (!acik) { if (birikim.trim()) sonuc.push(birikim.trim()); birikim = ''; }
    });
    if (birikim.trim()) sonuc.push(birikim.trim());
    for (let i = sonuc.length - 1; i > 0; i--) if (/^[a-zçğıöşü]/.test(sonuc[i])) { sonuc[i - 1] += ' ' + sonuc[i]; sonuc.splice(i, 1); }
    // çok uzun cümleleri virgülden böl (Ahenk satır başına ~600 karakter)
    return sonuc.flatMap((c) => (c.length > 420 ? c.split(/(?<=,)\s+/).reduce((a, x) => { if (a.length && (a[a.length - 1] + ' ' + x).length < 300) a[a.length - 1] += ' ' + x; else a.push(x); return a; }, []) : [c]));
  }

  function bul(liste, metin) {
    const r = [];
    liste.forEach((x) => { x.re.lastIndex = 0; const m = x.re.exec(metin); if (m) r.push({ x, konum: m.index, son: m.index + m[0].length }); });
    return r.sort((a, b) => a.konum - b.konum);
  }

  function uygula(girdi) {
    const satirlar = String(girdi || '').replace(/\r/g, '').split('\n');
    const meta = []; const govde = [];
    satirlar.forEach((s) => (/^\s*#/.test(s) ? meta.push(s.trim()) : govde.push(s)));
    const metaVar = (a) => meta.some((m) => new RegExp('^#\\s*' + a, 'i').test(m));
    // paragraflar
    const paragraflar = govde.join('\n').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    if (!metaVar('ba[sş]l[iı]k')) {
      const ilk = paragraflar[0] || '';
      if (ilk && ilk.length < 60 && !/[.!?:]$/.test(ilk) && !ilk.includes('\n')) { meta.unshift('# Başlık: ' + ilk.replace(/^#+\s*/, '')); paragraflar.shift(); }
      else meta.unshift('# Başlık: Benim Hikâyem');
    }
    const cikti = []; const rapor = { sahne: 0, efekt: 0, karakter: 0, ortamlar: new Set(), muzikler: new Set() };
    const karakterler = new Map();
    let ortam = new Set(); let muzik = null; let sonEfekt = {}; let cumleNo = 0;
    const genelMuzik = (() => { const h = bul(MUZIK, paragraflar.join(' ').toLocaleLowerCase('tr')); return h.length ? h[0].x.id : null; })();

    paragraflar.forEach((par, pi) => {
      const kucuk = par.toLocaleLowerCase('tr');
      // zaten etiketli satırlar: olduğu gibi bırak
      if (/^\[.*\]$/m.test(par) || /^\s*\{[^}]*\}\s*$/m.test(par)) {
        par.split('\n').forEach((s) => cikti.push(s));
        cikti.push('');
        if (/^\[/.test(par)) rapor.sahne++;
        return;
      }
      // sahne: yer ve hava
      const bulunan = bul(ORTAMLAR, kucuk).map((b) => b.x);
      const yeniYer = bulunan.find((x) => YER.has(x.id));
      const yeniHava = bulunan.filter((x) => HAVA.has(x.id));
      const sonraki = new Set([...ortam].filter((id) => !(yeniYer && YER.has(id))));
      if (yeniYer) sonraki.add(yeniYer.id);
      yeniHava.forEach((x) => { sonraki.add(x.id); if (x.id === 'firtina') { sonraki.delete('yagmur'); sonraki.delete('ruzgar'); } });
      if (sonraki.has('firtina')) { sonraki.delete('yagmur'); sonraki.delete('ruzgar'); }
      if (yeniYer && IC.has(yeniYer.id)) { sonraki.delete('ruzgar'); if (yeniYer.id === 'uzay') ['yagmur', 'firtina', 'gece'].forEach((x) => sonraki.delete(x)); }
      // ev içi ile dış mekân havası birlikte olmasın (yağmur pencereden duyulabilir, rüzgâr kalsın)
      const anlatim = kucuk.replace(/["“][^"”]*["”]/g, ' ').replace(/^[—–-].*$/gm, ' ').replace(/^[^:\n]{1,28}:.*$/gm, ' ');
      const mh = bul(MUZIK, anlatim);
      const yeniMuzik = mh.length ? mh[0].x.id : (pi === 0 && genelMuzik === 'masal' ? 'masal' : null);
      const degisti = pi === 0 || [...sonraki].sort().join() !== [...ortam].sort().join() || (yeniMuzik && yeniMuzik !== muzik);
      if (degisti) {
        const adBul = (yeniYer && yeniYer.ad) || (yeniHava[0] && yeniHava[0].ad) || (pi === 0 ? 'Başlangıç' : 'Devamı');
        const parcalar = ['sahne: ' + adBul];
        if (sonraki.size) parcalar.push('ortam: ' + [...sonraki].join(', '));
        if (yeniMuzik) parcalar.push('müzik: ' + yeniMuzik);
        if (cikti.length && cikti[cikti.length - 1] !== '') cikti.push('');
        cikti.push('[' + parcalar.join(' | ') + ']');
        rapor.sahne++; sonraki.forEach((x) => rapor.ortamlar.add(x)); if (yeniMuzik) rapor.muzikler.add(yeniMuzik);
        ortam = sonraki; if (yeniMuzik) muzik = yeniMuzik;
      }
      const zemin = ortam.has('orman') || ortam.has('kalabalik') ? 'cakil' : ortam.has('saat') ? 'tahta' : ortam.has('deniz') ? 'cakil' : 'tas';

      // satırlar: "Ad: söz" biçimi korunur; diğerleri cümlelere bölünür
      par.split('\n').forEach((satir) => {
        satir = satir.trim(); if (!satir) return;
        const konusma = satir.match(/^([^:{}\[\]()]{1,28}?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
        let birimler;
        if (konusma && !/^\d/.test(konusma[1]) && konusma[1].trim().split(/\s+/).length <= 3 && konusma[1].trim().split(/\s+/).every((w) => /^\p{Lu}/u.test(w))) {
          birimler = [{ kisi: konusma[1].trim(), ek: konusma[2] ? ' (' + konusma[2] + ')' : '', metin: konusma[3] }];
        } else {
          birimler = cumlelereBol(satir).map((c) => {
            // — Merhaba! / "Merhaba," dedi Ali.
            const ad = '(\\p{Lu}[\\p{L}]+(?:\\s\\p{Lu}[\\p{L}]+)?)';
            const sonEk = (m1) => m1.replace(/[,\s]+$/, '').replace(/([^.!?…])$/, '$1.');
            let m = c.match(/^[—–-]\s*(.+)$/);
            if (m) {
              let s2 = m[1].match(new RegExp('^(.*?)[,.!?]?\\s*[—–-]\\s*(?:diye\\s+)?' + ad + '\\s+' + KONUSMA_FIIL, 'u')); if (s2) return { kisi: s2[2], metin: sonEk(s2[1]) };
              s2 = m[1].match(new RegExp('^(.*?[,.!?…])\\s*(?:[—–-]\\s*)?(?:diye\\s+)?' + KONUSMA_FIIL + '\\s+' + ad + '\\.?$', 'u')); if (s2) return { kisi: s2[2], metin: sonEk(s2[1]) };
              return { kisi: 'KONUŞAN', metin: m[1] };
            }
            m = c.match(new RegExp('^["“](.+?)["”][,.]?\\s*(?:diye\\s+)?' + KONUSMA_FIIL + '\\s+' + ad + '\\.?$', 'u'));
            if (m) return { kisi: m[2], metin: sonEk(m[1]) };
            m = c.match(/^(.+?)\s*:\s*["“](.+)["”]$/u);
            if (m) { const ozne = m[1].split(/\s+/)[0].replace(/[sı]?ı$|si$|sı$|su$|sü$/, ''); return [{ kisi: null, metin: m[1] + '.' }, { kisi: ozne || 'KONUŞAN', metin: m[2] }]; }
            m = c.match(new RegExp('^["“](.+?)["”][,.]?\\s*(?:diye\\s+)?(\\p{Lu}[\\p{L}]+(?:\\s\\p{Lu}[\\p{L}]+)?)\\s+' + KONUSMA_FIIL, 'u'));
            if (m) return { kisi: m[2], metin: m[1].replace(/[,]$/, '.') };
            m = c.match(new RegExp('^(\\p{Lu}[\\p{L}]+(?:\\s\\p{Lu}[\\p{L}]+)?)\\s+' + KONUSMA_FIIL + '[:,]?\\s*["“](.+?)["”]', 'u'));
            if (m) return { kisi: m[1], metin: m[2] };
            return { kisi: null, metin: c };
          }).flat();
        }
        birimler.forEach((b) => {
          cumleNo++;
          let metin = b.metin;
          if (!/\{[^}]*\}/.test(metin)) {
            const ef = bul(EFEKTLER, metin.toLocaleLowerCase('tr')).filter((e) => !sonEfekt[e.x.id] || cumleNo - sonEfekt[e.x.id] > 2).slice(0, 2);
            // sondan başa ekle ki konumlar kaymasın
            ef.reverse().forEach((e) => {
              let p = e.x.p || '';
              if (e.x.id === 'adim' || e.x.id === 'kosu') p = (p + ' ' + zemin).trim();
              const etiket = ' {' + e.x.id + (p ? ' ' + p.replace(/n=(\d+)/, '$1') : '') + '}';
              // kelimenin sonuna (boşluk ya da noktalama öncesine) yerleştir
              let yer = e.son; while (yer < metin.length && /[\p{L}']/u.test(metin[yer])) yer++;
              metin = metin.slice(0, yer) + etiket + metin.slice(yer);
              sonEfekt[e.x.id] = cumleNo; rapor.efekt++;
            });
          }
          if (b.kisi) {
            const ad = b.kisi.toLocaleUpperCase('tr');
            if (!karakterler.has(ad)) karakterler.set(ad, b.kisi);
            cikti.push(ad + (b.ek || '') + ': ' + metin);
          } else cikti.push('ANLATICI: ' + metin);
        });
      });
      cikti.push('');
    });

    // karakterler
    if (!metaVar('karakter')) {
      const liste = ['ANLATICI=anlatici']; let n = 0;
      karakterler.forEach((orj, ad) => {
        if (ad === 'ANLATICI') return;
        const ip = PROFIL_IPUCU.find(([re]) => re.test(orj));
        liste.push(ad + '=' + (ip ? ip[1] : SIRA[n++ % SIRA.length]));
      });
      meta.push('# Karakterler: ' + liste.join(', '));
      rapor.karakter = karakterler.size;
    }
    if (!metaVar('t[uü]r')) meta.push('# Tür: ' + ({ masal: 'Masal', gerilim: 'Macera', huzunlu: 'Dram', neseli: 'Komedi' }[genelMuzik] || 'Macera'));
    if (!metaVar('kapak')) meta.push('# Kapak: ' + (rapor.ortamlar.has('uzay') ? 'uzay' : rapor.ortamlar.has('istasyon') || rapor.ortamlar.has('tren_ici') ? 'istasyon' : rapor.ortamlar.has('deniz') ? 'deniz' : genelMuzik === 'masal' || rapor.ortamlar.has('orman') ? 'masal' : rapor.ortamlar.has('gece') || genelMuzik === 'gerilim' ? 'gece' : 'maske'));
    // ilk sahneye açılış müziği
    const ilkSahne = cikti.findIndex((s) => s.startsWith('['));
    if (ilkSahne >= 0 && !cikti.some((s) => s.includes('{giris_muzigi'))) cikti.splice(ilkSahne + 1, 0, '{giris_muzigi}');
    const metin = meta.join('\n') + '\n\n' + cikti.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
    return { metin, rapor: { sahne: rapor.sahne, efekt: rapor.efekt, karakter: rapor.karakter, ortamlar: [...rapor.ortamlar], muzikler: [...rapor.muzikler] } };
  }

  window.OtoSes = { uygula };
})();
