/* Radyo Tiyatro — dışa ve içe aktarma
 *  senaryo(.txt)   : etiketli metin; ortam, müzik ve efektlerin yerleri içinde. Stüdyo'ya geri yüklenebilir.
 *  cizelge(.html)  : sesli senaryo çizelgesi — her repliğin zamanı, sahnesi, çalan ortam sesleri ve efektleri.
 *                    Tarayıcıda açılır, yazdırılabilir / PDF yapılabilir.
 *  paket(.json)    : birden çok hikâye tek dosyada; başka bilgisayara taşımak için.
 */
(function () {
  'use strict';
  const SM = window.SesMotoru, RT = window.RadyoTiyatro;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const zaman = (sn) => { sn = Math.max(0, Math.round(sn)); return String(Math.floor(sn / 60)).padStart(2, '0') + ':' + String(sn % 60).padStart(2, '0'); };
  const efAd = (id) => (SM.EFEKT[id] ? SM.EFEKT[id].ikon + ' ' + SM.EFEKT[id].ad : id);
  const orAd = (id) => (SM.ORTAM[id] ? SM.ORTAM[id].ikon + ' ' + SM.ORTAM[id].ad : id);
  const parametre = (p) => { const x = []; if (!p) return ''; if (p.n) x.push(p.n + ' kez'); if (p.zemin) x.push(p.zemin); if (p.ses === 0.45) x.push('uzak'); if (p.ses === 1.3) x.push('yüksek'); if (p.pan < 0) x.push('solda'); if (p.pan > 0) x.push('sağda'); return x.length ? ' (' + x.join(', ') + ')' : ''; };

  const SENARYO_BASLIK = `// ─────────────────────────────────────────────────────────────
// Radyo Tiyatro senaryosu — Stüdyo > "İçe aktar" ile geri yüklenebilir.
// Seslerin yerleri metnin içinde yazılıdır:
//   [sahne: Ad | ortam: yagmur, sehir | müzik: gerilim]  → sahne boyunca çalan arka plan sesleri
//   KİŞİ: Söz {efekt}                                    → efekt cümlenin o noktasında çalar
//   {efekt 6 cakil}  tek başına efekt (bitince devam eder)   {efekt devam}  beklemeden devam
//   (2)  2 saniye sessizlik      KİŞİ (telefon): ...  ses efekti
// "//" ile başlayan satırlar açıklamadır, oynatılmaz.
// ─────────────────────────────────────────────────────────────
`;
  function senaryo(metin) {
    const temiz = String(metin).replace(/^\/\/.*\n?/gm, '').trim();
    return SENARYO_BASLIK + '\n' + temiz + '\n';
  }

  function cizelge(metin, hiz) {
    const h = RT.cozumle(metin); const c = RT.zamanCizelgesi(h, hiz || 1);
    const kullanilan = { ortam: new Set(), efekt: new Set(), muzik: new Set() };
    let satirHTML = '';
    c.satirlar.forEach((s) => {
      if (s.tip === 'sahne') {
        s.ortamlar.forEach((o) => kullanilan.ortam.add(o)); if (s.muzik) kullanilan.muzik.add(s.muzik);
        satirHTML += `<tr class="sahne"><td>${zaman(s.t)}</td><td colspan="3">🎬 <b>${esc(s.sahne || 'Sahne')}</b>${s.yanki ? ' · yankılı' : ''}</td><td>${s.ortamlar.map(orAd).map(esc).join('<br>') || '—'}${s.muzik ? '<br>' + esc(orAd(s.muzik)) : ''}</td></tr>`;
      } else if (s.tip === 'konusma') {
        s.efektler.forEach((e) => kullanilan.efekt.add(e.id));
        satirHTML += `<tr><td>${zaman(s.t)}</td><td><b>${esc(s.kisi)}</b><br><small>${esc((RT.PROFIL[s.profil] || {}).ad || '')}${s.isleme ? ' · ' + esc(s.isleme) : ''}</small></td><td colspan="2">${esc(s.metin)}</td><td>${s.efektler.map((e) => `${zaman(e.t)} ${esc(efAd(e.id) + parametre(e.p))}`).join('<br>')}</td></tr>`;
      } else if (s.tip === 'efekt') {
        kullanilan.efekt.add(s.id);
        satirHTML += `<tr class="efekt"><td>${zaman(s.t)}</td><td colspan="3"><i>Ses efekti${s.bekle ? '' : ' (konuşmayla birlikte sürer)'}</i></td><td>${esc(efAd(s.id) + parametre(s.p))}</td></tr>`;
      } else if (s.tip === 'bekle') {
        satirHTML += `<tr class="efekt"><td>${zaman(s.t)}</td><td colspan="3"><i>${s.sure} saniye sessizlik</i></td><td></td></tr>`;
      }
    });
    const kar = Object.entries(h.karakterler).map(([, k]) => `<li><b>${esc(k.ad)}</b> — ${esc((RT.PROFIL[k.profil] || {}).ad || k.profil)}</li>`).join('');
    return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(h.meta.baslik)} — Sesli senaryo çizelgesi</title>
<style>body{font-family:system-ui,'Segoe UI',sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#16213e}h1{margin:0}p.alt{color:#555;margin:4px 0 16px}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{border:1px solid #d8dbe8;padding:6px 8px;vertical-align:top;text-align:left}th{background:#0b1a3e;color:#fff}
td:first-child{white-space:nowrap;font-variant-numeric:tabular-nums;color:#555}tr.sahne td{background:#fff4d6}tr.efekt td{background:#f4f6fb}small{color:#666}
.kutular{display:flex;gap:16px;flex-wrap:wrap;margin:12px 0 18px}.kutu{flex:1 1 220px;border:1px solid #d8dbe8;border-radius:10px;padding:10px 14px}.kutu h3{margin:0 0 6px;font-size:15px}.kutu ul{margin:0;padding-left:18px}
@media print{body{margin:0}th{background:#ddd;color:#000}}</style></head><body>
<h1>🎭 ${esc(h.meta.baslik)}</h1><p class="alt">${esc(h.meta.tur)} • yaklaşık ${Math.max(1, Math.round(c.toplam / 60))} dakika • Radyo Tiyatro sesli senaryo çizelgesi</p>
${h.meta.aciklama ? `<p>${esc(h.meta.aciklama)}</p>` : ''}
<div class="kutular"><div class="kutu"><h3>Karakterler ve ses tipleri</h3><ul>${kar}</ul></div>
<div class="kutu"><h3>Arka plan sesleri</h3><ul>${[...kullanilan.ortam].map((o) => `<li>${esc(orAd(o))} <small>(ortam: ${o})</small></li>`).join('') || '<li>—</li>'}</ul></div>
<div class="kutu"><h3>Müzikler</h3><ul>${[...kullanilan.muzik].map((o) => `<li>${esc(orAd(o))} <small>(müzik: ${o})</small></li>`).join('') || '<li>—</li>'}</ul></div>
<div class="kutu"><h3>Efektler</h3><ul>${[...kullanilan.efekt].map((o) => `<li>${esc(efAd(o))} <small>{${o}}</small></li>`).join('') || '<li>—</li>'}</ul></div></div>
<table><thead><tr><th>Zaman</th><th>Kim</th><th colspan="2">Metin</th><th>Sesler</th></tr></thead><tbody>${satirHTML}</tbody></table>
<p class="alt" style="margin-top:16px">Zamanlar tahminidir; gerçek süre seslendirme hızına göre biraz değişebilir. Seslendirme: Ahenk (https://github.com/ozguradmin/ahenk-turkish-tts), CC BY 4.0 — sentetik ses.</p>
<details><summary>Etiketli senaryo metni</summary><pre style="white-space:pre-wrap;font-size:13px">${esc(String(metin).trim())}</pre></details>
</body></html>`;
  }

  function paket(hikayeler) {
    return JSON.stringify({ uygulama: 'Radyo Tiyatro', surum: 1, tarih: new Date().toISOString().slice(0, 10), hikayeler: hikayeler.map((x) => ({ id: x.id, metin: String(x.metin).trim() + '\n' })) }, null, 1);
  }
  // .txt ya da .json içeriğini hikâye listesine çevirir
  function oku(ad, icerik) {
    if (/\.json$/i.test(ad) || /^\s*\{/.test(icerik)) {
      const j = JSON.parse(icerik);
      const liste = Array.isArray(j) ? j : j.hikayeler;
      if (!Array.isArray(liste)) throw new Error('Bu dosyada hikâye bulunamadı.');
      return liste.filter((x) => x && x.metin).map((x) => ({ metin: x.metin }));
    }
    return [{ metin: icerik }];
  }
  // metin etiketsiz mi? (o zaman otomatik ses ekleme önerilir)
  const etiketsiz = (metin) => !/\[[^\]]*(sahne|ortam)[^\]]*\]|\{[a-zçğıöşü_]+[^}]*\}/i.test(metin);

  window.DisaAktar = { senaryo, cizelge, paket, oku, etiketsiz };
})();
