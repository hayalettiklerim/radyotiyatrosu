/* Radyo Tiyatro — kapak resimleri (kodla çizilir, internet gerekmez).
 * Kapak türleri: sherlock, cumhuriyet, uzay, masal, dostluk, postaci, istasyon, orman, deniz, gece, maske (varsayılan)
 */
(function () {
  'use strict';
  let sayac = 0;
  const yildizlar = (n, w, h, s) => { let o = ''; let x = s || 7; const r = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; }; for (let i = 0; i < n; i++) o += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * 1.4 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.7 + 0.3).toFixed(2)}"/>`; return o; };

  const CIZIM = {
    sherlock: (u) => `
      <defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2a4a"/><stop offset="1" stop-color="#05070f"/></linearGradient>
      <radialGradient id="l${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe6a0" stop-opacity=".95"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>
      <path d="M0 160V70h22V50h18v20h16V40h26v120zM120 160V60h20V35h30v25h30v100z" fill="#0c1222" opacity=".9"/>
      <g fill="#ffd27a" opacity=".5"><rect x="130" y="70" width="6" height="8"/><rect x="150" y="70" width="6" height="8"/><rect x="170" y="90" width="6" height="8"/><rect x="60" y="80" width="6" height="8"/></g>
      <circle cx="40" cy="50" r="34" fill="url(#l${u})"/>
      <rect x="37" y="52" width="5" height="108" fill="#111"/><path d="M30 40h19l-3 14H33z" fill="#2a2a2a" stroke="#ffcf6b"/><circle cx="39.5" cy="47" r="4" fill="#fff5c8"/>
      <g fill="#050505">
        <path d="M112 160c-2-30 2-60 10-74 6-10 22-10 28 0 8 14 12 44 10 74z"/>
        <ellipse cx="136" cy="64" rx="13" ry="15"/>
        <path d="M112 56c6-4 42-4 48 0-6 4-42 4-48 0z"/><path d="M122 56c0-14 6-22 14-22s14 8 14 22z"/>
        <path d="M118 92c-8 18-10 40-8 68h8z"/>
      </g>
      <g stroke="#9fb4ff" stroke-width=".8" opacity=".35">${Array.from({ length: 30 }, (_, i) => `<line x1="${(i * 37) % 200}" y1="${(i * 53) % 160}" x2="${((i * 37) % 200) - 4}" y2="${((i * 53) % 160) + 12}"/>`).join('')}</g>`,
    cumhuriyet: (u) => `
      <defs><linearGradient id="g${u}" x1="0" x2="1"><stop offset="0" stop-color="#b30a0f"/><stop offset=".5" stop-color="#e30a17"/><stop offset="1" stop-color="#9d070c"/></linearGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>
      <path d="M0 0q50 20 100 0t100 0v160H0z" fill="#000" opacity=".08"/>
      <circle cx="84" cy="80" r="40" fill="#fff"/><circle cx="94" cy="80" r="32" fill="#e30a17"/>
      <polygon fill="#fff" transform="translate(128 80) rotate(-18)" points="0,-17 4,-5.5 16.2,-5.3 6.5,2.1 10,13.8 0,6.8 -10,13.8 -6.5,2.1 -16.2,-5.3 -4,-5.5"/>
      <rect x="0" y="150" width="200" height="10" fill="#000" opacity=".2"/>`,
    uzay: (u) => `
      <defs><radialGradient id="g${u}" cx=".3" cy=".3" r="1"><stop offset="0" stop-color="#2a3c86"/><stop offset=".6" stop-color="#0c1440"/><stop offset="1" stop-color="#030616"/></radialGradient>
      <radialGradient id="p${u}" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#ffd39a"/><stop offset="1" stop-color="#c2561c"/></radialGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>${yildizlar(60, 200, 160, 11)}
      <circle cx="150" cy="40" r="22" fill="url(#p${u})"/><ellipse cx="150" cy="40" rx="38" ry="8" fill="none" stroke="#ffe3b0" stroke-width="3" opacity=".8" transform="rotate(-18 150 40)"/>
      <circle cx="40" cy="150" r="60" fill="#cfd6e6"/><circle cx="25" cy="125" r="8" fill="#aab3c6"/><circle cx="60" cy="140" r="5" fill="#aab3c6"/>
      <g transform="translate(100 92) rotate(-15)">
        <rect x="-13" y="-4" width="26" height="30" rx="9" fill="#f3f5fa" stroke="#8892aa"/>
        <circle cx="0" cy="-14" r="14" fill="#f3f5fa" stroke="#8892aa"/><circle cx="0" cy="-14" r="9" fill="#1e2a55"/><circle cx="-3" cy="-17" r="3" fill="#7fb7ff"/>
        <rect x="-22" y="0" width="10" height="20" rx="5" fill="#f3f5fa" stroke="#8892aa"/><rect x="12" y="0" width="10" height="20" rx="5" fill="#f3f5fa" stroke="#8892aa"/>
        <rect x="-11" y="24" width="9" height="14" rx="4" fill="#f3f5fa" stroke="#8892aa"/><rect x="2" y="24" width="9" height="14" rx="4" fill="#f3f5fa" stroke="#8892aa"/>
        <rect x="-6" y="4" width="12" height="8" fill="#ff7b2e"/>
      </g>`,
    masal: (u) => `
      <defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a8f"/><stop offset=".55" stop-color="#ef8d5a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>${yildizlar(18, 200, 50, 3)}
      <circle cx="160" cy="34" r="12" fill="#fff4c8"/>
      <g fill="#3b2a6b">
        <rect x="60" y="70" width="80" height="70"/><rect x="50" y="48" width="22" height="92"/><rect x="128" y="48" width="22" height="92"/><rect x="88" y="34" width="24" height="60"/>
        <polygon points="47,48 61,20 75,48"/><polygon points="125,48 139,20 153,48"/><polygon points="85,34 100,4 115,34"/>
        <path d="M60 70h80v-6h-8v4h-8v-4h-8v4h-8v-4h-8v4h-8v-4h-8v4h-8v-4h-8z"/>
      </g>
      <path d="M92 140v-22a8 8 0 0 1 16 0v22z" fill="#ffd27a"/>
      <g fill="#ffe38a"><rect x="57" y="62" width="6" height="9" rx="3"/><rect x="135" y="62" width="6" height="9" rx="3"/><rect x="97" y="48" width="6" height="9" rx="3"/></g>
      <path d="M0 140q50-14 100 0t100 0v20H0z" fill="#2c6b3a"/><path d="M0 150q60-10 120 0t80 0v10H0z" fill="#1f4f2b"/>`,
    dostluk: (u) => `
      <defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9a4a"/><stop offset=".55" stop-color="#ffcf7a"/><stop offset=".56" stop-color="#2d6fa8"/><stop offset="1" stop-color="#173f66"/></linearGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>
      <circle cx="100" cy="88" r="26" fill="#fff1b0" opacity=".9"/>
      <g stroke="#fff" stroke-width="1.5" opacity=".6"><path d="M20 105h30M120 112h40M60 120h50M10 128h40"/></g>
      <path d="M0 140q40-8 90 2t110-4v22H0z" fill="#e8b46a"/>
      <g fill="#2a1a12">
        <circle cx="76" cy="110" r="8"/><path d="M66 140c0-14 4-22 10-22s10 8 10 22z"/>
        <circle cx="112" cy="112" r="7.5"/><path d="M103 140c0-13 4-20 9-20s9 7 9 20z"/><path d="M84 128l20 0" stroke="#2a1a12" stroke-width="3"/>
      </g>
      <path d="M112 112 L150 36" stroke="#333" stroke-width=".8"/>
      <polygon points="150,22 162,36 150,52 138,36" fill="#e63946" stroke="#fff" stroke-width="1.2"/><path d="M150 22v30M138 36h24" stroke="#fff" stroke-width=".8"/>
      <path d="M150 52q-6 8 2 14t-2 14" stroke="#ffd166" stroke-width="2" fill="none"/>`,
    postaci: (u) => `
      <defs><linearGradient id="g${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb7ff"/><stop offset="1" stop-color="#bfe6ff"/></linearGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>
      <g fill="#fff" opacity=".8"><ellipse cx="40" cy="30" rx="22" ry="8"/><ellipse cx="150" cy="22" rx="28" ry="9"/></g>
      <rect x="0" y="120" width="200" height="40" fill="#7ac05a"/><rect x="0" y="118" width="200" height="6" fill="#5d9b44"/>
      <g fill="#e94e3c" stroke="#7a1d14" stroke-width="1.5"><rect x="18" y="70" width="40" height="50"/><polygon points="12,72 38,48 64,72"/></g>
      <rect x="32" y="92" width="12" height="28" fill="#7a1d14"/>
      <g transform="translate(96 46) rotate(-8)"><rect width="78" height="52" rx="4" fill="#fffdf2" stroke="#b28b42" stroke-width="2"/><path d="M0 0l39 30L78 0" fill="none" stroke="#b28b42" stroke-width="2"/><rect x="58" y="6" width="14" height="16" fill="#e94e3c"/></g>
      <g fill="none" stroke="#222" stroke-width="3"><circle cx="110" cy="134" r="14"/><circle cx="158" cy="134" r="14"/><path d="M110 134l18-22h22l8 22M128 112l-6-8M150 112l-4-10h8"/></g>`,
    maske: (u) => `
      <defs><radialGradient id="g${u}" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#6a1a0a"/><stop offset="1" stop-color="#160404"/></radialGradient></defs>
      <rect width="200" height="160" fill="url(#g${u})"/>
      <use href="#maskeler" x="30" y="20" width="140" height="120"/>`,
  };
  CIZIM.istasyon = CIZIM.sherlock; CIZIM.gece = CIZIM.sherlock; CIZIM.orman = CIZIM.masal; CIZIM.deniz = CIZIM.dostluk; CIZIM.tarihi = CIZIM.cumhuriyet;

  window.kapakSVG = function (tur) {
    const u = 'k' + (++sayac);
    const f = CIZIM[tur] || CIZIM.maske;
    return `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${f(u)}</svg>`;
  };
  window.KAPAK_TURLERI = Object.keys(CIZIM);
})();
