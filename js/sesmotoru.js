/* Radyo Tiyatro — Ses Motoru
 * Bütün "hayatın sesleri" burada, ses dosyası kullanmadan Web Audio ile üretilir; internet gerekmez.
 * Her efekt ve ortam herhangi bir ses bağlamında (canlı AudioContext ya da dışa aktarma için OfflineAudioContext)
 * çalışabilir: fonksiyonlar (c, out, t, p) alır. c: bağlam, out: bağlanacak düğüm, t: başlama zamanı, p: ayarlar.
 * İsteğe bağlı: sesler/efektler/liste.js içinde gerçek kayıt tanımlanırsa (http üzerinden açıldığında) o kullanılır.
 */
(function () {
  'use strict';

  // ---------- yardımcılar ----------
  const R = (a, b) => a + Math.random() * (b - a);
  const RI = (a, b) => Math.floor(R(a, b + 1));
  const sec = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const tamponlar = new WeakMap();

  function gurultuTamponu(c, tur) {
    let m = tamponlar.get(c);
    if (!m) { m = {}; tamponlar.set(c, m); }
    if (m[tur]) return m[tur];
    const n = Math.floor(c.sampleRate * 4);
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    if (tur === 'beyaz') {
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    } else if (tur === 'pembe') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
    } else { // kahverengi
      let last = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
    // döngü sınırında tık olmasın
    const f = Math.floor(c.sampleRate * 0.05);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[n - 1 - i] *= k; }
    m[tur] = b;
    return b;
  }

  function gurultu(c, tur, t, sure, dongu) {
    const s = c.createBufferSource();
    s.buffer = gurultuTamponu(c, tur);
    s.loop = !!dongu;
    const ofs = R(0, 3);
    s.start(t, ofs);
    if (sure != null) s.stop(t + sure + 0.05);
    return s;
  }
  function osc(c, tip, f, t, sure) {
    const o = c.createOscillator();
    o.type = tip; o.frequency.setValueAtTime(f, t);
    o.start(t); if (sure != null) o.stop(t + sure + 0.05);
    return o;
  }
  function filtre(c, tip, f, Q) {
    const b = c.createBiquadFilter();
    b.type = tip; b.frequency.value = f; if (Q != null) b.Q.value = Q;
    return b;
  }
  function kazanc(c, v) { const g = c.createGain(); g.gain.value = v == null ? 1 : v; return g; }
  function pan(c, v) {
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = v; return p; }
    return kazanc(c, 1);
  }
  function zincir(...d) { for (let i = 0; i < d.length - 1; i++) d[i].connect(d[i + 1]); return d[0]; }
  // vur-sön zarfı
  function zarf(g, t, tepe, atak, sonum) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(tepe, t + atak);
    g.gain.setTargetAtTime(0.0001, t + atak, sonum / 3);
  }
  function tutZarf(g, t, tepe, atak, tut, birak) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(tepe, t + atak);
    g.gain.setValueAtTime(tepe, t + atak + tut);
    g.gain.linearRampToValueAtTime(0.0001, t + atak + tut + birak);
  }
  // kısa gürültü patlaması (adım, tık, alkış...)
  function patlama(c, out, t, { tur = 'beyaz', ftip = 'bandpass', f = 1000, Q = 1, tepe = 0.5, atak = 0.002, sonum = 0.08, pn = 0 } = {}) {
    const s = gurultu(c, tur, t, atak + sonum * 1.5);
    const fl = filtre(c, ftip, f, Q); const g = kazanc(c, 0); const p = pan(c, pn);
    zincir(s, fl, g, p, out); zarf(g, t, tepe, atak, sonum);
  }
  function ton(c, out, t, { tip = 'sine', f = 440, f2 = null, sure = 0.3, tepe = 0.3, atak = 0.005, sonum = null, pn = 0, ftip = null, ff = 2000, Q = 1 } = {}) {
    const o = osc(c, tip, f, t, sure + 0.2);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    const g = kazanc(c, 0); const p = pan(c, pn);
    if (ftip) zincir(o, filtre(c, ftip, ff, Q), g, p, out); else zincir(o, g, p, out);
    zarf(g, t, tepe, atak, sonum == null ? sure : sonum);
    return o;
  }

  // ---------- tek seferlik efektler ----------
  // Her biri süreyi (saniye) döndürür.
  function adimlar(c, out, t, p) {
    const n = p.n || 6, zemin = p.zemin || 'tas', aralik = p.aralik || (p.kos ? 0.3 : 0.52);
    let pn = p.pan == null ? -0.2 : p.pan;
    for (let i = 0; i < n; i++) {
      const tt = t + i * aralik + R(-0.03, 0.03);
      const sol = i % 2 === 0; const v = (sol ? 0.9 : 0.8) * (p.ses || 1);
      if (zemin === 'tahta') {
        ton(c, out, tt, { f: R(110, 140), f2: 70, sure: 0.12, tepe: 0.45 * v, pn });
        patlama(c, out, tt, { f: 700, Q: 2, tepe: 0.35 * v, sonum: 0.06, pn });
        patlama(c, out, tt + 0.07, { f: 1400, Q: 3, tepe: 0.12 * v, sonum: 0.03, pn });
      } else if (zemin === 'cakil' || zemin === 'kar') {
        const kar = zemin === 'kar';
        for (let k = 0; k < (kar ? 10 : 14); k++) {
          patlama(c, out, tt + R(0, 0.16), { ftip: kar ? 'lowpass' : 'highpass', f: kar ? R(1500, 2500) : R(1800, 4000), Q: 0.7, tepe: R(0.08, 0.2) * v, sonum: R(0.01, 0.03), pn });
        }
        patlama(c, out, tt, { tur: 'kahverengi', ftip: 'lowpass', f: 400, tepe: 0.3 * v, sonum: 0.08, pn });
      } else { // taş / kaldırım
        patlama(c, out, tt, { f: R(1100, 1500), Q: 1.4, tepe: 0.55 * v, sonum: 0.05, pn });
        patlama(c, out, tt, { tur: 'kahverengi', ftip: 'lowpass', f: 300, tepe: 0.3 * v, sonum: 0.06, pn });
        patlama(c, out, tt + 0.06, { f: R(2200, 2800), Q: 2, tepe: 0.18 * v, sonum: 0.03, pn });
      }
      if (p.yaklas) pn += 0.4 / n;
    }
    return n * aralik + 0.2;
  }

  function kapiVur(c, out, t, p) {
    const n = p.n || 3;
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.24 + (i === n - 1 ? 0.05 : 0);
      ton(c, out, tt, { f: R(170, 200), f2: 120, sure: 0.12, tepe: 0.7 });
      patlama(c, out, tt, { f: 500, Q: 1.5, tepe: 0.6, sonum: 0.07 });
      patlama(c, out, tt, { f: 2000, Q: 2, tepe: 0.15, sonum: 0.02 });
    }
    return n * 0.24 + 0.4;
  }

  function kapiGicirti(c, out, t) {
    const sure = 1.6;
    const o = osc(c, 'sawtooth', 35, t, sure);
    o.frequency.setValueAtTime(35, t);
    o.frequency.linearRampToValueAtTime(70, t + 0.5);
    o.frequency.linearRampToValueAtTime(45, t + 1.0);
    o.frequency.linearRampToValueAtTime(85, t + 1.4);
    const f1 = filtre(c, 'bandpass', 900, 12);
    f1.frequency.setValueAtTime(800, t); f1.frequency.linearRampToValueAtTime(1500, t + 0.8); f1.frequency.linearRampToValueAtTime(1100, t + sure);
    const f2 = filtre(c, 'bandpass', 2300, 9);
    const g = kazanc(c, 0); const g2 = kazanc(c, 0.5);
    o.connect(f1); o.connect(f2); f2.connect(g2); f1.connect(g); g2.connect(g); g.connect(out);
    tutZarf(g, t, 0.9, 0.1, sure - 0.4, 0.3);
    return sure;
  }

  function kapiKapan(c, out, t) {
    ton(c, out, t, { f: 90, f2: 45, sure: 0.35, tepe: 0.9 });
    patlama(c, out, t, { tur: 'kahverengi', ftip: 'lowpass', f: 500, tepe: 0.8, sonum: 0.25 });
    patlama(c, out, t + 0.02, { f: 1800, Q: 3, tepe: 0.3, sonum: 0.04 });
    patlama(c, out, t + 0.12, { f: 3200, Q: 4, tepe: 0.15, sonum: 0.03 }); // mandal
    return 0.7;
  }

  function korna(c, out, t, p) {
    const n = p.n || 1; let tt = t; const pn = p.pan || R(-0.5, 0.5);
    for (let i = 0; i < n; i++) {
      const uzun = n === 1 ? 0.6 : (i === n - 1 ? 0.5 : 0.18);
      const g = kazanc(c, 0); const lp = filtre(c, 'lowpass', 2200, 1); const ws = c.createWaveShaper();
      const cur = new Float32Array(256); for (let k = 0; k < 256; k++) { const x = k / 128 - 1; cur[k] = Math.tanh(x * 3); }
      ws.curve = cur;
      [415, 520].forEach((f) => osc(c, 'square', f, tt, uzun).connect(ws));
      zincir(ws, lp, g, pan(c, pn), out);
      tutZarf(g, tt, 0.22 * (p.ses || 1), 0.01, uzun, 0.05);
      tt += uzun + 0.12;
    }
    return tt - t + 0.2;
  }

  function arabaGecis(c, out, t, p) {
    const sure = p.sure || 4.5; const yon = p.yon || (Math.random() < 0.5 ? 1 : -1); const v = p.ses || 1;
    const motor = osc(c, 'sawtooth', 70, t, sure);
    motor.frequency.setValueAtTime(R(75, 90), t);
    motor.frequency.linearRampToValueAtTime(R(60, 70), t + sure);
    const lastik = gurultu(c, 'pembe', t, sure);
    const lp = filtre(c, 'lowpass', 500, 1); const lp2 = filtre(c, 'bandpass', 900, 0.6);
    const g = kazanc(c, 0); const p1 = pan(c, -yon);
    motor.connect(lp); lastik.connect(lp2); lp.connect(g); lp2.connect(g); zincir(g, p1, out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5 * v, t + sure * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    lp.frequency.setValueAtTime(250, t); lp.frequency.linearRampToValueAtTime(900, t + sure * 0.5); lp.frequency.linearRampToValueAtTime(250, t + sure);
    if (p1.pan) { p1.pan.setValueAtTime(-yon, t); p1.pan.linearRampToValueAtTime(yon, t + sure); }
    return sure;
  }

  function fren(c, out, t) {
    const o = osc(c, 'sine', 2900, t, 1.4); const lfo = osc(c, 'sine', 9, t, 1.4); const lg = kazanc(c, 60);
    lfo.connect(lg); lg.connect(o.frequency);
    const g = kazanc(c, 0); zincir(o, g, out); tutZarf(g, t, 0.12, 0.05, 0.9, 0.4);
    const n = gurultu(c, 'pembe', t, 1.4); const g2 = kazanc(c, 0); zincir(n, filtre(c, 'bandpass', 1500, 0.7), g2, out); tutZarf(g2, t, 0.3, 0.05, 0.8, 0.5);
    return 1.5;
  }

  function trenDuduk(c, out, t, p) {
    const sure = p.uzun ? 2.4 : 1.5; const g = kazanc(c, 0); const bp = filtre(c, 'bandpass', 900, 0.8);
    const lfo = osc(c, 'sine', 5.5, t, sure + 0.5); const lg = kazanc(c, 5); lfo.connect(lg);
    [392, 494, 587].forEach((f) => { const o = osc(c, 'sawtooth', f * 0.98, t, sure + 0.5); o.frequency.linearRampToValueAtTime(f, t + 0.15); lg.connect(o.frequency); o.connect(bp); });
    const nefes = gurultu(c, 'beyaz', t, sure + 0.5); const ng = kazanc(c, 0.06); zincir(nefes, filtre(c, 'bandpass', 2500, 1), ng, bp);
    zincir(bp, g, pan(c, p.pan || 0.3), out);
    tutZarf(g, t, 0.35 * (p.ses || 1), 0.12, sure, 0.45);
    return sure + 0.6;
  }

  function trenGelis(c, out, t, p) {
    const sure = p.sure || 8; const v = p.ses || 1;
    // gürleme
    const r = gurultu(c, 'kahverengi', t, sure); const rl = filtre(c, 'lowpass', 180, 0.7); const rg = kazanc(c, 0);
    zincir(r, rl, rg, out);
    rg.gain.setValueAtTime(0.0001, t); rg.gain.exponentialRampToValueAtTime(0.9 * v, t + sure * 0.7); rg.gain.exponentialRampToValueAtTime(0.25 * v, t + sure);
    // ray takırtısı, yavaşlayarak
    let tt = t + 0.5; let aralik = 0.55;
    while (tt < t + sure - 0.8) {
      const yak = Math.min(1, (tt - t) / (sure * 0.7));
      patlama(c, out, tt, { tur: 'kahverengi', ftip: 'lowpass', f: 600, tepe: 0.5 * yak * v, sonum: 0.06 });
      patlama(c, out, tt + 0.11, { f: 1200, Q: 1, tepe: 0.3 * yak * v, sonum: 0.04 });
      tt += aralik; aralik *= 1.04;
    }
    // fren çığlığı ve buhar
    const fz = t + sure * 0.72;
    fren(c, out, fz);
    const b = gurultu(c, 'beyaz', t + sure - 1.2, 1.4); const bg = kazanc(c, 0); zincir(b, filtre(c, 'highpass', 2500), bg, out); tutZarf(bg, t + sure - 1.2, 0.18 * v, 0.1, 0.6, 0.6);
    if (p.duduk !== false) trenDuduk(c, out, t + 0.6, { ses: 0.6 * v, pan: -0.3 });
    return sure + 0.4;
  }

  function gokGurultusu(c, out, t, p) {
    const sure = p.sure || 5; const v = p.ses || 1; const yakin = p.yakin !== false;
    if (yakin) patlama(c, out, t, { ftip: 'highpass', f: 1200, tepe: 0.5 * v, atak: 0.002, sonum: 0.3 });
    const n = gurultu(c, 'kahverengi', t, sure); const lp = filtre(c, 'lowpass', 400, 0.5); const g = kazanc(c, 0);
    zincir(n, lp, g, out);
    g.gain.setValueAtTime(0.0001, t);
    let tt = t; g.gain.linearRampToValueAtTime(1.2 * v, t + (yakin ? 0.08 : 0.6));
    for (let i = 0; i < 6; i++) { tt += R(0.3, 0.8); g.gain.linearRampToValueAtTime(R(0.4, 1.1) * v * (1 - i / 7), tt); }
    g.gain.linearRampToValueAtTime(0.0001, t + sure);
    lp.frequency.setValueAtTime(600, t); lp.frequency.exponentialRampToValueAtTime(120, t + sure);
    return sure;
  }

  function telefon(c, out, t, p) {
    const n = p.n || 2;
    for (let k = 0; k < n; k++) {
      const tt = t + k * 2.6;
      const g = kazanc(c, 0); const am = osc(c, 'square', 22, tt, 1.6); const amg = kazanc(c, 0.5);
      const mix = kazanc(c, 0.5); am.connect(amg); amg.connect(mix.gain);
      osc(c, 'sine', 1150, tt, 1.6).connect(mix); osc(c, 'sine', 1430, tt, 1.6).connect(mix); osc(c, 'triangle', 2300, tt, 1.6).connect(mix);
      zincir(mix, filtre(c, 'bandpass', 1500, 0.8), g, out); tutZarf(g, tt, 0.25, 0.01, 1.5, 0.08);
    }
    return n * 2.6;
  }

  function kopek(c, out, t, p) {
    const n = p.n || 2; const pn = p.pan || R(-0.6, 0.6);
    for (let i = 0; i < n; i++) {
      const tt = t + i * R(0.32, 0.45);
      const o = osc(c, 'sawtooth', 520, tt, 0.25); o.frequency.setValueAtTime(R(480, 560), tt); o.frequency.exponentialRampToValueAtTime(260, tt + 0.16);
      const nz = gurultu(c, 'beyaz', tt, 0.2); const ng = kazanc(c, 0.35);
      const bp = filtre(c, 'bandpass', 1100, 2); const bp2 = filtre(c, 'bandpass', 2400, 3); const g = kazanc(c, 0);
      o.connect(bp); o.connect(bp2); nz.connect(ng); ng.connect(bp);
      const m = kazanc(c, 1); bp.connect(m); bp2.connect(m); zincir(m, g, pan(c, pn), out);
      g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.9, tt + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.2);
    }
    return n * 0.42 + 0.2;
  }

  function kedi(c, out, t) {
    const o = osc(c, 'sawtooth', 450, t, 0.9);
    o.frequency.setValueAtTime(450, t); o.frequency.linearRampToValueAtTime(780, t + 0.25); o.frequency.linearRampToValueAtTime(520, t + 0.8);
    const bp = filtre(c, 'bandpass', 900, 4); bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1800, t + 0.3); bp.frequency.linearRampToValueAtTime(900, t + 0.8);
    const g = kazanc(c, 0); zincir(o, bp, g, out); tutZarf(g, t, 0.5, 0.08, 0.5, 0.25);
    return 1;
  }

  function kus(c, out, t, p) {
    const n = p.n || RI(3, 6); const pn = p.pan == null ? R(-0.8, 0.8) : p.pan; const v = p.ses || 1; const taban = R(2400, 3600);
    let tt = t;
    for (let i = 0; i < n; i++) {
      const d = R(0.05, 0.13);
      ton(c, out, tt, { f: taban * R(0.9, 1.1), f2: taban * R(1.2, 1.6), sure: d, tepe: 0.12 * v, atak: 0.01, sonum: d, pn });
      tt += d + R(0.03, 0.12);
    }
    return tt - t + 0.1;
  }

  function okulZili(c, out, t, p) {
    const sure = p.sure || 2.2;
    const g = kazanc(c, 0); const am = osc(c, 'square', 28, t, sure); const ag = kazanc(c, 0.5); const mix = kazanc(c, 0.5);
    am.connect(ag); ag.connect(mix.gain);
    [1320, 2650, 3960].forEach((f, i) => { const o = osc(c, 'sine', f, t, sure); const og = kazanc(c, [0.6, 0.25, 0.12][i]); zincir(o, og, mix); });
    zincir(mix, g, out); tutZarf(g, t, 0.28, 0.01, sure, 0.15);
    return sure + 0.2;
  }

  function bisikletZili(c, out, t, p) {
    const n = p.n || 2;
    for (let i = 0; i < n; i++) {
      const tt = t + i * 0.22;
      [1, 2.76, 5.4].forEach((m, k) => ton(c, out, tt, { f: 2100 * m, sure: 0.8, tepe: [0.2, 0.08, 0.04][k], atak: 0.002, sonum: 0.8 }));
    }
    return n * 0.22 + 0.8;
  }

  function can(c, out, t, p) {
    const n = p.n || 3; const f0 = p.f || 196; const aralik = p.aralik || 2.2;
    for (let i = 0; i < n; i++) {
      const tt = t + i * aralik;
      [[0.5, 0.3, 5], [1, 0.5, 4], [1.19, 0.25, 3], [1.5, 0.2, 2.5], [2, 0.25, 2], [2.52, 0.12, 1.5], [3.0, 0.08, 1.2], [4.1, 0.05, 0.8]].forEach(([m, a, d]) =>
        ton(c, out, tt, { f: f0 * m, sure: d, tepe: a * 0.6, atak: 0.003, sonum: d }));
      patlama(c, out, tt, { f: 3000, Q: 1, tepe: 0.1, sonum: 0.03 });
    }
    return (n - 1) * aralik + 4.5;
  }

  function nal(c, out, t, p) {
    const n = p.n || 8; const aralik = p.aralik || 0.5; const pn = p.pan || 0;
    for (let i = 0; i < n; i++) {
      const tt = t + i * aralik;
      [0, 0.09, 0.22].forEach((o, k) => {
        ton(c, out, tt + o, { f: k === 1 ? 1050 : 820, sure: 0.05, tepe: 0.35, atak: 0.001, sonum: 0.05, pn, ftip: 'bandpass', ff: 900, Q: 3 });
        patlama(c, out, tt + o, { f: 2500, Q: 2, tepe: 0.15, sonum: 0.02, pn });
      });
    }
    return n * aralik + 0.3;
  }

  function damla(c, out, t, p) {
    const n = p.n || 3;
    for (let i = 0; i < n; i++) ton(c, out, t + i * R(0.5, 0.9), { f: R(700, 1000), f2: R(1500, 2200), sure: 0.05, tepe: 0.25, atak: 0.002, sonum: 0.08, pn: R(-0.4, 0.4) });
    return n * 0.8;
  }

  function camKirilma(c, out, t) {
    patlama(c, out, t, { ftip: 'highpass', f: 2500, tepe: 0.8, sonum: 0.25 });
    for (let i = 0; i < 26; i++) {
      const tt = t + R(0, 0.9) * R(0, 1);
      ton(c, out, tt, { f: R(2500, 8000), sure: R(0.05, 0.3), tepe: R(0.04, 0.12), atak: 0.001, pn: R(-0.7, 0.7) });
    }
    return 1.3;
  }

  function alkis(c, out, t, p) {
    const sure = p.sure || 3.5; const yog = p.yogunluk || 45; const v = p.ses || 1;
    const adet = Math.floor(sure * yog);
    for (let i = 0; i < adet; i++) {
      const tt = t + Math.random() * sure;
      const yakl = Math.min(1, (tt - t) / 0.4) * Math.min(1, (t + sure - tt) / 1.0);
      patlama(c, out, tt, { f: R(900, 2400), Q: R(0.8, 2), tepe: R(0.1, 0.25) * yakl * v, sonum: R(0.02, 0.05), pn: R(-0.9, 0.9) });
    }
    return sure + 0.2;
  }

  function kalp(c, out, t, p) {
    const n = p.n || 4; const aralik = p.aralik || 0.85;
    for (let i = 0; i < n; i++) {
      const tt = t + i * aralik;
      ton(c, out, tt, { f: 62, f2: 40, sure: 0.15, tepe: 0.9, atak: 0.01, sonum: 0.15, ftip: 'lowpass', ff: 150 });
      ton(c, out, tt + 0.22, { f: 55, f2: 38, sure: 0.12, tepe: 0.6, atak: 0.01, sonum: 0.12, ftip: 'lowpass', ff: 150 });
    }
    return n * aralik;
  }

  function roket(c, out, t, p) {
    const sure = p.sure || 7;
    const n = gurultu(c, 'kahverengi', t, sure); const n2 = gurultu(c, 'beyaz', t, sure);
    const lp = filtre(c, 'lowpass', 200, 0.6); const hp = filtre(c, 'bandpass', 1500, 0.4);
    const g = kazanc(c, 0); const g2 = kazanc(c, 0);
    zincir(n, lp, g, out); zincir(n2, hp, g2, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.3, t + 1.5); g.gain.setValueAtTime(1.3, t + sure * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.25, t + 1.2); g2.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    lp.frequency.setValueAtTime(120, t); lp.frequency.linearRampToValueAtTime(500, t + 2); lp.frequency.linearRampToValueAtTime(150, t + sure);
    return sure;
  }

  function bip(c, out, t, p) {
    const n = p.n || 3; const f = p.f || 1250;
    for (let i = 0; i < n; i++) ton(c, out, t + i * 0.28, { tip: 'square', f, sure: 0.12, tepe: 0.08, atak: 0.003, sonum: 0.05, ftip: 'lowpass', ff: 3000 });
    return n * 0.28 + 0.1;
  }

  function alarm(c, out, t, p) {
    const sure = p.sure || 3;
    const o = osc(c, 'sawtooth', 600, t, sure); const g = kazanc(c, 0);
    for (let k = 0; k < sure / 0.5; k++) { o.frequency.setValueAtTime(600, t + k * 0.5); o.frequency.linearRampToValueAtTime(1100, t + k * 0.5 + 0.45); }
    zincir(o, filtre(c, 'lowpass', 2500), g, out); tutZarf(g, t, 0.12, 0.02, sure - 0.1, 0.1);
    return sure;
  }

  function sihir(c, out, t, p) {
    const notalar = [0, 4, 7, 12, 16, 19, 24, 28];
    notalar.forEach((n, i) => {
      const f = 880 * Math.pow(2, n / 12);
      ton(c, out, t + i * 0.08, { f, sure: 1.2, tepe: 0.12, atak: 0.003, sonum: 1.2, pn: R(-0.7, 0.7) });
      ton(c, out, t + i * 0.08 + 0.01, { f: f * 2.01, sure: 0.6, tepe: 0.04, atak: 0.003, sonum: 0.6 });
    });
    const s = gurultu(c, 'beyaz', t, 1.5); const g = kazanc(c, 0); zincir(s, filtre(c, 'highpass', 6000), g, out); tutZarf(g, t, 0.05, 0.3, 0.4, 0.8);
    return 1.9;
  }

  function kibrit(c, out, t) {
    patlama(c, out, t, { ftip: 'highpass', f: 3000, tepe: 0.5, sonum: 0.12 });
    const s = gurultu(c, 'pembe', t + 0.1, 1.2); const g = kazanc(c, 0); zincir(s, filtre(c, 'lowpass', 900), g, out); tutZarf(g, t + 0.1, 0.4, 0.15, 0.4, 0.6);
    return 1.4;
  }

  function kagit(c, out, t) {
    for (let i = 0; i < 30; i++) patlama(c, out, t + R(0, 0.8), { f: R(2500, 6000), Q: 1, tepe: R(0.05, 0.18), sonum: R(0.01, 0.04), pn: R(-0.3, 0.3) });
    return 1;
  }

  function dusme(c, out, t) {
    ton(c, out, t, { f: 80, f2: 35, sure: 0.4, tepe: 1, atak: 0.003 });
    patlama(c, out, t, { tur: 'kahverengi', ftip: 'lowpass', f: 700, tepe: 0.9, sonum: 0.3 });
    return 0.7;
  }

  function topAtisi(c, out, t, p) {
    const n = p.n || 1; const aralik = p.aralik || 2.5;
    for (let i = 0; i < n; i++) {
      const tt = t + i * aralik;
      patlama(c, out, tt, { tur: 'beyaz', ftip: 'lowpass', f: 3000, tepe: 0.9, sonum: 0.15 });
      ton(c, out, tt, { f: 60, f2: 28, sure: 0.8, tepe: 1, atak: 0.002 });
      const r = gurultu(c, 'kahverengi', tt, 2.5); const g = kazanc(c, 0); zincir(r, filtre(c, 'lowpass', 250), g, out); zarf(g, tt, 1, 0.01, 2.2);
    }
    return (n - 1) * aralik + 2.5;
  }

  function vapurDuduk(c, out, t, p) {
    const sure = p.sure || 2.8; const g = kazanc(c, 0); const lp = filtre(c, 'lowpass', 700, 1);
    [110, 165, 220.5].forEach((f) => osc(c, 'sawtooth', f, t, sure + 0.6).connect(lp));
    zincir(lp, g, pan(c, p.pan || -0.4), out); tutZarf(g, t, 0.3, 0.25, sure, 0.6);
    return sure + 0.9;
  }

  function fanfar(c, out, t) {
    const notalar = [[392, 0, 0.22], [523, 0.25, 0.22], [659, 0.5, 0.22], [784, 0.75, 0.6], [659, 1.45, 0.2], [784, 1.7, 1.2]];
    notalar.forEach(([f, d, s]) => {
      const tt = t + d; const g = kazanc(c, 0); const lp = filtre(c, 'lowpass', 600, 2);
      [f, f * 1.003].forEach((ff) => osc(c, 'sawtooth', ff, tt, s + 0.3).connect(lp));
      lp.frequency.setValueAtTime(500, tt); lp.frequency.linearRampToValueAtTime(3000, tt + 0.06); lp.frequency.setTargetAtTime(1500, tt + 0.06, 0.1);
      zincir(lp, g, out); tutZarf(g, tt, 0.14, 0.03, s, 0.15);
    });
    return 3.1;
  }

  function esinti(c, out, t, p) {
    const sure = p.sure || 3; const s = gurultu(c, 'pembe', t, sure); const bp = filtre(c, 'bandpass', 400, 1.2); const g = kazanc(c, 0);
    zincir(s, bp, g, pan(c, R(-0.5, 0.5)), out);
    bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(1100, t + sure * 0.5); bp.frequency.linearRampToValueAtTime(350, t + sure);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9 * (p.ses || 1), t + sure * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + sure);
    return sure;
  }

  function dalga(c, out, t, p) {
    const sure = p.sure || 5; const s = gurultu(c, 'pembe', t, sure); const lp = filtre(c, 'lowpass', 400, 0.5); const g = kazanc(c, 0);
    zincir(s, lp, g, out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.8 * (p.ses || 1), t + sure * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + sure);
    lp.frequency.setValueAtTime(300, t); lp.frequency.linearRampToValueAtTime(3500, t + sure * 0.45); lp.frequency.linearRampToValueAtTime(600, t + sure);
    return sure;
  }

  function marti(c, out, t, p) {
    const n = p.n || RI(2, 4); const pn = p.pan == null ? R(-0.8, 0.8) : p.pan; let tt = t;
    for (let i = 0; i < n; i++) {
      const o = osc(c, 'sawtooth', 1300, tt, 0.45); o.frequency.setValueAtTime(R(1200, 1400), tt); o.frequency.linearRampToValueAtTime(R(1700, 1900), tt + 0.12); o.frequency.linearRampToValueAtTime(R(1100, 1300), tt + 0.4);
      const g = kazanc(c, 0); zincir(o, filtre(c, 'bandpass', 1600, 3), g, pan(c, pn), out); tutZarf(g, tt, 0.12 * (p.ses || 1), 0.03, 0.3, 0.1);
      tt += R(0.45, 0.7);
    }
    return tt - t;
  }

  function baykus(c, out, t, p) {
    [[0, 0.35], [0.55, 0.2], [0.85, 0.5]].forEach(([d, s]) => {
      const o = osc(c, 'sine', 370, t + d, s); o.frequency.setValueAtTime(390, t + d); o.frequency.linearRampToValueAtTime(350, t + d + s);
      const g = kazanc(c, 0); zincir(o, g, pan(c, p.pan || 0.6), out); tutZarf(g, t + d, 0.18 * (p.ses || 1), 0.06, s - 0.1, 0.12);
    });
    return 1.6;
  }

  function anons(c, out, t) { // gar anonsu "ding-dong"
    ton(c, out, t, { f: 784, sure: 1.4, tepe: 0.25, sonum: 1.4, atak: 0.004 });
    ton(c, out, t + 0.55, { f: 659, sure: 1.8, tepe: 0.25, sonum: 1.8, atak: 0.004 });
    ton(c, out, t + 1.1, { f: 523, sure: 2, tepe: 0.22, sonum: 2, atak: 0.004 });
    return 3;
  }

  function tezahurat(c, out, t, p) {
    const sure = p.sure || 4;
    const s = gurultu(c, 'pembe', t, sure); const bp = filtre(c, 'bandpass', 700, 1.5); const bp2 = filtre(c, 'bandpass', 1400, 2); const g = kazanc(c, 0);
    s.connect(bp); s.connect(bp2); bp.connect(g); bp2.connect(g); g.connect(out);
    bp.frequency.setValueAtTime(500, t); bp.frequency.linearRampToValueAtTime(900, t + 1); bp.frequency.linearRampToValueAtTime(700, t + sure);
    tutZarf(g, t, 0.9 * (p.ses || 1), 0.6, sure - 1.6, 1);
    alkis(c, out, t + 0.3, { sure: sure - 0.3, yogunluk: 50, ses: 0.8 });
    return sure;
  }

  function nefes(c, out, t) { // derin nefes / şaşkınlık
    const s = gurultu(c, 'pembe', t, 1.6); const bp = filtre(c, 'bandpass', 1200, 0.8); const g = kazanc(c, 0); zincir(s, bp, g, out);
    tutZarf(g, t, 0.25, 0.5, 0.2, 0.8);
    return 1.7;
  }

  function saatTik(c, out, t, p) {
    const n = p.n || 6;
    for (let i = 0; i < n; i++) patlama(c, out, t + i * 0.5, { f: i % 2 ? 2600 : 3200, Q: 6, tepe: 0.35, sonum: 0.02 });
    return n * 0.5;
  }

  function girisMuzigi(c, out, t) {
    // radyo tiyatrosu açılış müziği: çan + yükselen akor
    const akor = [261.6, 329.6, 392, 523.3];
    akor.forEach((f, i) => ton(c, out, t + i * 0.18, { tip: 'triangle', f, sure: 2.5, tepe: 0.14, sonum: 2.5, atak: 0.01 }));
    const g = kazanc(c, 0); const lp = filtre(c, 'lowpass', 1200);
    [130.8, 196, 261.6, 329.6].forEach((f) => { osc(c, 'sawtooth', f, t + 0.6, 3.4).connect(lp); osc(c, 'sawtooth', f * 1.005, t + 0.6, 3.4).connect(lp); });
    zincir(lp, g, out); tutZarf(g, t + 0.6, 0.05, 0.8, 1.6, 1);
    can(c, out, t + 0.75, { n: 1, f: 523, aralik: 1 });
    return 4.2;
  }

  // ---------- ortamlar (sürekli sesler) ----------
  // kur(c, g, t0, s): sürekli kaynakları başlatır, kaynak listesini döndürür.
  // olaylar: [(c, g, t, s) => sonraki olaya kadar saniye]
  const ORTAM = {
    ruzgar: {
      ad: 'Rüzgâr', ikon: '🌬️',
      kur(c, g, t) {
        const kay = [];
        [[350, 0.8, -0.5], [700, 1.4, 0.5]].forEach(([f, Q, p], i) => {
          const s = gurultu(c, 'pembe', t, null, true); const bp = filtre(c, 'bandpass', f, Q); const kg = kazanc(c, 0.7);
          zincir(s, bp, kg, pan(c, p), g); kay.push(s); this['bp' + i] = bp; this['kg' + i] = kg;
        });
        return kay;
      },
      olaylar: [function (c, g, t) {
        const d = R(1.5, 4);
        [0, 1].forEach((i) => {
          const bp = this['bp' + i], kg = this['kg' + i]; if (!bp) return;
          bp.frequency.setTargetAtTime(R(i ? 500 : 250, i ? 1300 : 700), t, d / 2);
          kg.gain.setTargetAtTime(R(0.25, 1), t, d / 2);
        });
        return d;
      }],
    },
    yagmur: {
      ad: 'Yağmur', ikon: '🌧️',
      kur(c, g, t) {
        const s = gurultu(c, 'pembe', t, null, true); const hp = filtre(c, 'highpass', 500); const lp = filtre(c, 'lowpass', 7000); const kg = kazanc(c, 0.55);
        zincir(s, hp, lp, kg, g);
        const s2 = gurultu(c, 'kahverengi', t, null, true); const k2 = kazanc(c, 0.25); zincir(s2, filtre(c, 'lowpass', 300), k2, g);
        return [s, s2];
      },
      olaylar: [function (c, g, t) {
        ton(c, g, t, { f: R(2000, 5000), f2: R(5000, 7000), sure: 0.015, tepe: R(0.02, 0.07), atak: 0.001, sonum: 0.02, pn: R(-1, 1) });
        return R(0.01, 0.06);
      }],
    },
    firtina: {
      ad: 'Fırtına', ikon: '⛈️',
      kur(c, g, t) { return ORTAM.yagmur.kur.call(this, c, g, t).concat(ORTAM.ruzgar.kur.call(this, c, g, t)); },
      olaylar: [function (c, g, t) { return ORTAM.yagmur.olaylar[0].call(this, c, g, t); },
        function (c, g, t) { return ORTAM.ruzgar.olaylar[0].call(this, c, g, t); },
        function (c, g, t) { if (this.ilk) gokGurultusu(c, g, t, { yakin: Math.random() < 0.4, ses: R(0.5, 0.9) }); this.ilk = true; return R(7, 15); }],
    },
    sehir: {
      ad: 'Şehir trafiği', ikon: '🚗',
      kur(c, g, t) {
        const s = gurultu(c, 'kahverengi', t, null, true); const k = kazanc(c, 0.6); zincir(s, filtre(c, 'lowpass', 220), k, g);
        const s2 = gurultu(c, 'pembe', t, null, true); const k2 = kazanc(c, 0.06); zincir(s2, filtre(c, 'bandpass', 900, 0.5), k2, g);
        return [s, s2];
      },
      olaylar: [function (c, g, t) { arabaGecis(c, g, t, { sure: R(3, 5.5), ses: R(0.35, 0.8) }); return R(2, 5); },
        function (c, g, t) { if (this.ilk) korna(c, g, t, { n: RI(1, 2), ses: R(0.3, 0.6) }); this.ilk = true; return R(6, 14); }],
    },
    kalabalik: {
      ad: 'Kalabalık', ikon: '👥',
      kur(c, g, t) {
        const kay = []; this.kg = [];
        [[450, 1.5], [900, 2.5], [1700, 3], [2600, 4]].forEach(([f, Q], i) => {
          const s = gurultu(c, 'pembe', t, null, true); const bp = filtre(c, 'bandpass', f, Q); const kg = kazanc(c, 0.5);
          zincir(s, bp, kg, pan(c, [-0.6, 0.4, -0.2, 0.7][i]), g); kay.push(s); this.kg.push(kg);
        });
        return kay;
      },
      olaylar: [function (c, g, t) { this.kg.forEach((k) => k.gain.setTargetAtTime(R(0.15, 0.7), t, 0.06)); return R(0.08, 0.2); }],
    },
    istasyon: {
      ad: 'Tren istasyonu', ikon: '🚉',
      kur(c, g, t) {
        const kay = ORTAM.kalabalik.kur.call(this, c, g, t);
        const s = gurultu(c, 'kahverengi', t, null, true); const k = kazanc(c, 0.35); zincir(s, filtre(c, 'lowpass', 160), k, g); kay.push(s);
        return kay;
      },
      olaylar: [function (c, g, t) { return ORTAM.kalabalik.olaylar[0].call(this, c, g, t); },
        function (c, g, t) { if (this.ilk) anons(c, g, t); this.ilk = true; return R(14, 25); },
        function (c, g, t) { if (this.ilk2) adimlar(c, g, t, { n: RI(4, 8), ses: 0.25, pan: R(-0.8, 0.8), aralik: R(0.42, 0.55) }); this.ilk2 = true; return R(3, 7); },
        function (c, g, t) { if (this.ilk3) trenDuduk(c, g, t, { ses: 0.25, pan: R(-0.9, 0.9) }); this.ilk3 = true; return R(18, 30); }],
    },
    tren_ici: {
      ad: 'Tren yolculuğu', ikon: '🚆',
      kur(c, g, t) {
        const s = gurultu(c, 'kahverengi', t, null, true); const k = kazanc(c, 0.8); zincir(s, filtre(c, 'lowpass', 200), k, g);
        const s2 = gurultu(c, 'pembe', t, null, true); const k2 = kazanc(c, 0.08); zincir(s2, filtre(c, 'bandpass', 600, 0.6), k2, g);
        return [s, s2];
      },
      olaylar: [function (c, g, t) {
        patlama(c, g, t, { tur: 'kahverengi', ftip: 'lowpass', f: 500, tepe: 0.55, sonum: 0.06 });
        patlama(c, g, t + 0.13, { tur: 'kahverengi', ftip: 'lowpass', f: 500, tepe: 0.45, sonum: 0.06 });
        patlama(c, g, t, { f: 1500, Q: 1, tepe: 0.12, sonum: 0.03 });
        return 1.05;
      }],
    },
    orman: {
      ad: 'Orman ve kuşlar', ikon: '🌳',
      kur(c, g, t) {
        const s = gurultu(c, 'pembe', t, null, true); const bp = filtre(c, 'bandpass', 900, 0.7); const k = kazanc(c, 0.12); zincir(s, bp, k, g);
        return [s];
      },
      olaylar: [function (c, g, t) { kus(c, g, t, { ses: R(0.5, 1) }); return R(0.8, 3); },
        function (c, g, t) { if (this.ilk) kus(c, g, t, { ses: R(0.3, 0.6), n: RI(5, 9) }); this.ilk = true; return R(2, 5); }],
    },
    gece: {
      ad: 'Gece (cırcır böcekleri)', ikon: '🌙',
      kur(c, g, t) { const s = gurultu(c, 'pembe', t, null, true); const k = kazanc(c, 0.04); zincir(s, filtre(c, 'lowpass', 400), k, g); return [s]; },
      olaylar: [function (c, g, t) {
        const pn = R(-0.8, 0.8); const f = R(4200, 4800);
        for (let i = 0; i < 3; i++) ton(c, g, t + i * 0.035, { f, sure: 0.025, tepe: 0.05, atak: 0.003, sonum: 0.02, pn });
        return R(0.25, 0.6);
      }, function (c, g, t) { if (this.ilk) baykus(c, g, t, { ses: 0.6, pan: R(-0.8, 0.8) }); this.ilk = true; return R(12, 22); }],
    },
    deniz: {
      ad: 'Deniz kıyısı', ikon: '🌊',
      kur(c, g, t) { const s = gurultu(c, 'kahverengi', t, null, true); const k = kazanc(c, 0.25); zincir(s, filtre(c, 'lowpass', 300), k, g); return [s]; },
      olaylar: [function (c, g, t) { const d = R(5, 8); dalga(c, g, t, { sure: d, ses: R(0.5, 0.9) }); return d * 0.75; },
        function (c, g, t) { if (this.ilk) marti(c, g, t, { ses: R(0.4, 0.8) }); this.ilk = true; return R(5, 12); }],
    },
    ates: {
      ad: 'Şömine / ateş', ikon: '🔥',
      kur(c, g, t) { const s = gurultu(c, 'kahverengi', t, null, true); const k = kazanc(c, 0.5); zincir(s, filtre(c, 'lowpass', 500), k, g); return [s]; },
      olaylar: [function (c, g, t) { patlama(c, g, t, { ftip: 'highpass', f: R(1500, 4000), tepe: R(0.05, 0.35), sonum: R(0.005, 0.02), pn: R(-0.4, 0.4) }); return R(0.03, 0.3); }],
    },
    saat: {
      ad: 'Duvar saati', ikon: '⏰',
      kur() { this.tik = 0; return []; },
      olaylar: [function (c, g, t) { patlama(c, g, t, { f: this.tik++ % 2 ? 2400 : 3000, Q: 7, tepe: 0.3, sonum: 0.025 }); return 1; }],
    },
    uzay: {
      ad: 'Uzay gemisi', ikon: '🚀',
      kur(c, g, t) {
        const lp = filtre(c, 'lowpass', 300, 2); const k = kazanc(c, 0.1);
        const kay = [55, 55.4, 82.5].map((f) => osc(c, 'sawtooth', f, t)); kay.forEach((o) => o.connect(lp)); zincir(lp, k, g);
        this.lp = lp;
        const s = gurultu(c, 'kahverengi', t, null, true); const k2 = kazanc(c, 0.25); zincir(s, filtre(c, 'lowpass', 120), k2, g); kay.push(s);
        return kay;
      },
      olaylar: [function (c, g, t) { this.lp.frequency.setTargetAtTime(R(200, 600), t, 2); return R(3, 6); },
        function (c, g, t) { if (this.ilk) bip(c, g, t, { n: RI(1, 3), f: sec([880, 1250, 1660]) }); this.ilk = true; return R(4, 9); }],
    },
    masal: {
      ad: 'Masal müziği', ikon: '✨', muzik: true,
      kur() { this.i = 0; return []; },
      olaylar: [function (c, g, t) {
        const olcek = [0, 2, 4, 7, 9, 12, 14, 16];
        const f = 523.25 * Math.pow(2, sec(olcek) / 12);
        ton(c, g, t, { f, sure: 1.8, tepe: 0.08, atak: 0.003, sonum: 1.8, pn: R(-0.5, 0.5) });
        ton(c, g, t, { f: f * 3, sure: 0.5, tepe: 0.015, atak: 0.003, sonum: 0.5 });
        if (this.i++ % 8 === 0) ton(c, g, t, { tip: 'triangle', f: 130.8 * sec([1, 1.5, 1.335]), sure: 3, tepe: 0.06, atak: 0.3, sonum: 3 });
        return sec([0.4, 0.4, 0.8]);
      }],
    },
    gerilim: {
      ad: 'Gerilim müziği', ikon: '🎻', muzik: true,
      kur(c, g, t) {
        const lp = filtre(c, 'lowpass', 500, 1); const k = kazanc(c, 0.08); const kay = [55, 58.3, 110.5].map((f) => osc(c, 'sawtooth', f, t));
        kay.forEach((o) => o.connect(lp)); zincir(lp, k, g); this.k = k; return kay;
      },
      olaylar: [function (c, g, t) { this.k.gain.setTargetAtTime(R(0.04, 0.12), t, 1.5); return R(2, 4); },
        function (c, g, t) { if (this.ilk) { ton(c, g, t, { f: 49, f2: 40, sure: 0.5, tepe: 0.5 }); ton(c, g, t + 0.9, { f: 49, f2: 40, sure: 0.5, tepe: 0.35 }); } this.ilk = true; return R(5, 9); }],
    },
    neseli: {
      ad: 'Neşeli müzik', ikon: '🎵', muzik: true,
      kur() { this.adim = 0; return []; },
      olaylar: [function (c, g, t) {
        const akorlar = [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]];
        const a = akorlar[Math.floor(this.adim / 8) % 4]; const i = this.adim % 8;
        const f = i % 2 === 0 ? a[0] / 2 : a[(i >> 1) % 3];
        ton(c, g, t, { tip: 'triangle', f, sure: 0.25, tepe: i % 2 === 0 ? 0.12 : 0.07, atak: 0.002, sonum: 0.25, pn: i % 2 ? 0.3 : -0.2 });
        if (i === 0 || i === 4) patlama(c, g, t, { tur: 'kahverengi', ftip: 'lowpass', f: 200, tepe: 0.25, sonum: 0.08 });
        if (i % 2 === 1) patlama(c, g, t, { ftip: 'highpass', f: 7000, tepe: 0.03, sonum: 0.03 });
        this.adim++;
        return 0.27;
      }],
    },
    huzunlu: {
      ad: 'Hüzünlü müzik', ikon: '🎹', muzik: true,
      kur() { this.adim = 0; return []; },
      olaylar: [function (c, g, t) {
        const akorlar = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
        const a = akorlar[this.adim++ % 4];
        a.forEach((f, i) => ton(c, g, t + i * 0.35, { tip: 'sine', f, sure: 3, tepe: 0.07, atak: 0.01, sonum: 3 }));
        ton(c, g, t, { tip: 'triangle', f: a[0] / 2, sure: 3.5, tepe: 0.06, atak: 0.2, sonum: 3.5 });
        return 2.8;
      }],
    },
  };

  const EFEKT = {
    adim: { ad: 'Ayak sesleri', ikon: '👣', fn: adimlar, kat: 'Hareket' },
    kosu: { ad: 'Koşma', ikon: '🏃', fn: (c, o, t, p) => adimlar(c, o, t, Object.assign({ kos: true, n: 10 }, p)), kat: 'Hareket' },
    kapi_vur: { ad: 'Kapı çalma', ikon: '🚪', fn: kapiVur, kat: 'Ev' },
    kapi_ac: { ad: 'Kapı gıcırtısı', ikon: '🚪', fn: kapiGicirti, kat: 'Ev' },
    kapi_kapan: { ad: 'Kapı kapanma', ikon: '🚪', fn: kapiKapan, kat: 'Ev' },
    telefon: { ad: 'Telefon zili', ikon: '☎️', fn: telefon, kat: 'Ev' },
    saat_tik: { ad: 'Saat tik-tak', ikon: '⏱️', fn: saatTik, kat: 'Ev' },
    kagit: { ad: 'Kâğıt hışırtısı', ikon: '📜', fn: kagit, kat: 'Ev' },
    kibrit: { ad: 'Kibrit çakma', ikon: '🔥', fn: kibrit, kat: 'Ev' },
    cam: { ad: 'Cam kırılması', ikon: '🪟', fn: camKirilma, kat: 'Ev' },
    dusme: { ad: 'Düşme / gümleme', ikon: '💥', fn: dusme, kat: 'Ev' },
    korna: { ad: 'Araba kornası', ikon: '📯', fn: korna, kat: 'Şehir' },
    araba: { ad: 'Geçen araba', ikon: '🚗', fn: arabaGecis, kat: 'Şehir' },
    fren: { ad: 'Fren sesi', ikon: '🛑', fn: fren, kat: 'Şehir' },
    bisiklet_zili: { ad: 'Bisiklet zili', ikon: '🚲', fn: bisikletZili, kat: 'Şehir' },
    tren_duduk: { ad: 'Tren düdüğü', ikon: '🚂', fn: trenDuduk, kat: 'Yolculuk' },
    tren_gelis: { ad: 'Tren gelişi', ikon: '🚆', fn: trenGelis, kat: 'Yolculuk' },
    vapur: { ad: 'Vapur düdüğü', ikon: '⛴️', fn: vapurDuduk, kat: 'Yolculuk' },
    anons: { ad: 'Gar anons sesi', ikon: '📢', fn: anons, kat: 'Yolculuk' },
    nal: { ad: 'At nalı', ikon: '🐎', fn: nal, kat: 'Yolculuk' },
    roket: { ad: 'Roket kalkışı', ikon: '🚀', fn: roket, kat: 'Bilim' },
    bip: { ad: 'Bip sinyali', ikon: '📡', fn: bip, kat: 'Bilim' },
    alarm: { ad: 'Alarm', ikon: '🚨', fn: alarm, kat: 'Bilim' },
    gok_gurultusu: { ad: 'Gök gürültüsü', ikon: '⚡', fn: gokGurultusu, kat: 'Doğa' },
    esinti: { ad: 'Rüzgâr esintisi', ikon: '🍃', fn: esinti, kat: 'Doğa' },
    dalga: { ad: 'Dalga', ikon: '🌊', fn: dalga, kat: 'Doğa' },
    damla: { ad: 'Su damlası', ikon: '💧', fn: damla, kat: 'Doğa' },
    kus: { ad: 'Kuş cıvıltısı', ikon: '🐦', fn: kus, kat: 'Hayvanlar' },
    marti: { ad: 'Martı', ikon: '🕊️', fn: marti, kat: 'Hayvanlar' },
    baykus: { ad: 'Baykuş', ikon: '🦉', fn: baykus, kat: 'Hayvanlar' },
    kopek: { ad: 'Köpek havlaması', ikon: '🐕', fn: kopek, kat: 'Hayvanlar' },
    kedi: { ad: 'Kedi miyavlaması', ikon: '🐈', fn: kedi, kat: 'Hayvanlar' },
    okul_zili: { ad: 'Okul zili', ikon: '🔔', fn: okulZili, kat: 'Okul' },
    can: { ad: 'Saat kulesi çanı', ikon: '🛎️', fn: can, kat: 'Şehir' },
    alkis: { ad: 'Alkış', ikon: '👏', fn: alkis, kat: 'İnsan' },
    tezahurat: { ad: 'Coşkulu kalabalık', ikon: '🎉', fn: tezahurat, kat: 'İnsan' },
    nefes: { ad: 'Derin nefes', ikon: '😮‍💨', fn: nefes, kat: 'İnsan' },
    kalp: { ad: 'Kalp atışı', ikon: '❤️', fn: kalp, kat: 'İnsan' },
    top_atisi: { ad: 'Top atışı (tören)', ikon: '🎆', fn: topAtisi, kat: 'Tören' },
    fanfar: { ad: 'Fanfar', ikon: '🎺', fn: fanfar, kat: 'Tören' },
    sihir: { ad: 'Sihir', ikon: '🪄', fn: sihir, kat: 'Masal' },
    giris_muzigi: { ad: 'Açılış müziği', ikon: '🎼', fn: girisMuzigi, kat: 'Müzik' },
  };
  // Türkçe karakterli ve kısa yazımlar da çalışsın
  const ESANLAM = {
    'adım': 'adim', ayak: 'adim', 'koşu': 'kosu', 'kapı': 'kapi_vur', 'kapı_vur': 'kapi_vur', 'kapı_çal': 'kapi_vur', kapi_cal: 'kapi_vur',
    'kapı_aç': 'kapi_ac', 'gıcırtı': 'kapi_ac', gicirti: 'kapi_ac', 'kapı_kapan': 'kapi_kapan', 'tren_düdük': 'tren_duduk', 'tren_düdüğü': 'tren_duduk',
    'tren_geliş': 'tren_gelis', tren: 'tren_gelis', 'gök_gürültüsü': 'gok_gurultusu', 'şimşek': 'gok_gurultusu', simsek: 'gok_gurultusu',
    'köpek': 'kopek', 'kuş': 'kus', 'martı': 'marti', 'baykuş': 'baykus', 'okul_zili': 'okul_zili', zil: 'okul_zili', 'çan': 'can',
    'alkış': 'alkis', 'tezahürat': 'tezahurat', kalabalik_cosku: 'tezahurat', 'kağıt': 'kagit', 'kâğıt': 'kagit', 'düşme': 'dusme',
    'top_atışı': 'top_atisi', top: 'top_atisi', 'esinti': 'esinti', 'rüzgâr_esintisi': 'esinti', 'vapur_düdüğü': 'vapur', 'bisiklet': 'bisiklet_zili',
    'giriş': 'giris_muzigi', 'giriş_müziği': 'giris_muzigi', 'kalp_atışı': 'kalp', 'nal': 'nal', at: 'nal', 'kedi': 'kedi', 'sihir': 'sihir',
  };
  const ORTAM_ESANLAM = {
    'rüzgar': 'ruzgar', 'rüzgâr': 'ruzgar', 'yağmur': 'yagmur', 'fırtına': 'firtina', 'şehir': 'sehir', trafik: 'sehir', 'kalabalık': 'kalabalik',
    'istasyon': 'istasyon', gar: 'istasyon', tren: 'tren_ici', 'tren_içi': 'tren_ici', 'şömine': 'ates', 'ateş': 'ates', 'saat': 'saat',
    'masal': 'masal', 'gerilim': 'gerilim', 'neşeli': 'neseli', 'hüzünlü': 'huzunlu', 'orman': 'orman', 'gece': 'gece', 'deniz': 'deniz', 'uzay': 'uzay',
  };
  const anahtar = (s) => String(s || '').trim().toLocaleLowerCase('tr').replace(/\s+/g, '_');
  function efektBul(ad) { const k = anahtar(ad); return EFEKT[k] ? k : (ESANLAM[k] || null); }
  function ortamBul(ad) { const k = anahtar(ad); return ORTAM[k] ? k : (ORTAM_ESANLAM[k] || null); }

  // ---------- gerçek kayıtlar (isteğe bağlı) ----------
  const kayitlar = {}; // id -> AudioBuffer
  async function kayitlariYukle(c) {
    const liste = window.GERCEK_SESLER || {};
    if (location.protocol === 'file:') return;
    await Promise.all(Object.entries(liste).map(async ([id, dosya]) => {
      try {
        const r = await fetch('sesler/efektler/' + dosya);
        if (!r.ok) return;
        kayitlar[id] = await c.decodeAudioData(await r.arrayBuffer());
      } catch (e) { console.warn('Ses dosyası okunamadı:', dosya, e); }
    }));
  }
  function kayitCal(c, out, t, buf, dongu) {
    const s = c.createBufferSource(); s.buffer = buf; s.loop = !!dongu; s.connect(out); s.start(t); return s;
  }

  // ---------- dışarıya açılan arayüz ----------
  function efektCal(c, out, id, t, p) {
    id = efektBul(id); if (!id) return 0;
    p = p || {};
    if (kayitlar[id]) { kayitCal(c, out, t, kayitlar[id]); return kayitlar[id].duration; }
    return EFEKT[id].fn(c, out, t, p) || 0;
  }

  // Bir ortamı başlatır. Dönüş: {g, planla(kadar), durdur(t, sure)}
  function ortamBaslat(c, out, id, t0, ses) {
    id = ortamBul(id); if (!id) return null;
    const tanim = ORTAM[id];
    const g = kazanc(c, 0); g.connect(out);
    const hedef = ses == null ? 1 : ses;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(hedef, t0 + 1.5);
    const durum = {};
    let kaynaklar;
    if (kayitlar['ortam_' + id]) kaynaklar = [kayitCal(c, g, t0, kayitlar['ortam_' + id], true)];
    else kaynaklar = tanim.kur.call(durum, c, g, t0, durum) || [];
    const sonraki = (kayitlar['ortam_' + id] ? [] : (tanim.olaylar || [])).map(() => t0 + 0.05);
    let bitti = Infinity;
    return {
      id, g, muzik: !!tanim.muzik,
      planla(kadar) {
        const son = Math.min(kadar, bitti);
        (tanim.olaylar || []).forEach((fn, i) => {
          if (sonraki[i] == null) return;
          let guv = 0;
          while (sonraki[i] < son && guv++ < 2000) {
            let dt = Math.max(0.005, fn.call(durum, c, g, sonraki[i], durum));
            // sık tekrarlanan küçük olaylar (damla, çıtırtı, cırcır) hafif modda seyreltilir
            if (dt < 0.6 && window.SesMotoru.yogunluk < 1) dt /= window.SesMotoru.yogunluk;
            sonraki[i] += dt;
          }
        });
      },
      durdur(t, sure) {
        sure = sure == null ? 1.5 : sure; bitti = t + sure;
        g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value || hedef, t); g.gain.linearRampToValueAtTime(0.0001, t + sure);
        kaynaklar.forEach((k) => { try { k.stop(t + sure + 0.1); } catch (e) { /* zaten durdu */ } });
        if (typeof AudioContext !== 'undefined' && c instanceof AudioContext) {
          setTimeout(() => { try { g.disconnect(); } catch (e) { /* */ } }, (sure + 3) * 1000 + Math.max(0, (t - c.currentTime) * 1000));
        }
      },
    };
  }

  // Ses işleme: telefon, radyo, robot, yankı
  function yankiTepkisi(c, sure, sonum) {
    const n = Math.floor(c.sampleRate * sure); const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, sonum); }
    return b;
  }
  // girdi -> çıktı zinciri kurar, ilk düğümü döndürür
  function sesIsleme(c, out, tur, t) {
    if (tur === 'telefon' || tur === 'radyo') {
      const hp = filtre(c, 'highpass', tur === 'telefon' ? 400 : 250, 0.7); const lp = filtre(c, 'lowpass', tur === 'telefon' ? 3200 : 4500, 0.7);
      const ws = c.createWaveShaper(); const cur = new Float32Array(512); for (let k = 0; k < 512; k++) { const x = k / 256 - 1; cur[k] = Math.tanh(x * 2.2) / Math.tanh(2.2); } ws.curve = cur;
      zincir(hp, lp, ws, out); return hp;
    }
    if (tur === 'robot') {
      const g = kazanc(c, 0); const mod = osc(c, 'sine', 55, t || 0); mod.connect(g.gain);
      const kuru = kazanc(c, 0.35); const giris = kazanc(c, 1);
      giris.connect(g); giris.connect(kuru); g.connect(out); kuru.connect(out);
      return giris;
    }
    if (tur === 'yanki' || tur === 'magara' || tur === 'salon') {
      const giris = kazanc(c, 1); const conv = c.createConvolver(); conv.buffer = yankiTepkisi(c, tur === 'magara' ? 3.5 : 2, tur === 'magara' ? 2.5 : 3.5);
      const islak = kazanc(c, tur === 'magara' ? 0.6 : 0.35);
      giris.connect(out); zincir(giris, conv, islak, out); return giris;
    }
    if (tur === 'fisilti') { const hp = filtre(c, 'highpass', 900, 0.7); const g = kazanc(c, 0.8); zincir(hp, g, out); return hp; }
    return out;
  }

  window.SesMotoru = {
    yogunluk: 1, EFEKT, ORTAM, efektBul, ortamBul, efektCal, ortamBaslat, sesIsleme, kayitlariYukle,
    yardim: { gurultu, filtre, kazanc, zincir },
  };
})();
