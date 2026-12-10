// Radyo Tiyatro için yerel (çevrimdışı) ayarlar. Asıl dosya: ozguradmin/ahenk-turkish-tts, site/js/config.js.
// Değişiklik: onnxruntime-web ve Pyodide internetten değil, uygulamanın içinden yüklenir.
export const VERSIONS = { ort: '1.30.0', pyodide: '0.27.7' };
export const CDN = {
  ortDist: new URL('../ort/', import.meta.url).href,
  pyodide: new URL('../pyodide/', import.meta.url).href, // yok: JavaScript ön ucu yeterli; Pyodide yalnız yedek
};
export const MAX_CHARS = 600;
