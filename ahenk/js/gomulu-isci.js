// Radyo Tiyatro: Ahenk Cep'in "gömülü" işçisi.
// Uygulama dosyaya çift tıklanarak (file://) açıldığında tarayıcılar modül işçilerini ve dosya okumayı engeller.
// Bu işçi tek bir dosya hâlinde paketlenir (build/paketle.sh) ve sayfa ona model dosyalarını ve WebAssembly'yi
// doğrudan verir; böylece hiçbir dosya okunmadan, sunucusuz ve internetsiz çalışır.
// Mesajlar: {type:'init', manifest, buffers:[text, cond, step, decoder], wasm}  {type:'say', id, text, style, steps, speed, seed}
import * as ort from '../ort/ort.wasm.bundle.min.mjs';
import { CepEngine, GRAPHS } from './engine.js';
import { prepare } from './front-native.js';

let engine = null;
let ready = null;
const post = (m, t) => self.postMessage(m, t || []);

async function init({ manifest, buffers, wasm }) {
  const t0 = performance.now();
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  ort.env.wasm.proxy = false;
  post({ type: 'status', stage: 'sessions', threads: 1 });
  const opts = { executionProviders: ['wasm'], graphOptimizationLevel: 'all', logSeverityLevel: 3 };
  const sessions = {};
  for (let i = 0; i < GRAPHS.length; i++) sessions[GRAPHS[i]] = await ort.InferenceSession.create(new Uint8Array(buffers[i]), opts);
  prepare('Merhaba.', 1, manifest.vocab);
  engine = new CepEngine(ort, sessions, manifest, (text, speed) => prepare(text, speed, manifest.vocab));
  await engine.say('Merhaba.', { steps: 2 });
  post({ type: 'ready', info: { backend: 'wasm', threads: 1, variant: 'f16', front: 'js', gomulu: true, ms: performance.now() - t0, sampleRate: manifest.sample_rate } });
}

async function say({ id, text, style = 'neutral', steps = 16, speed = 1, seed = 0 }) {
  await ready;
  const t0 = performance.now();
  const out = await engine.say(text, { style, steps, cfg: 2.0, speed, seed });
  post({ type: 'audio', id, audio: out.audio, sampleRate: out.sampleRate, spoken: out.spoken, ms: performance.now() - t0 }, [out.audio.buffer]);
}

self.onmessage = ({ data }) => {
  if (data.type === 'init') {
    ready = init(data);
    ready.catch((e) => { console.error(e); post({ type: 'error', stage: 'init', kind: 'engine', message: String((e && e.message) || e) }); });
  } else if (data.type === 'say') {
    say(data).catch((e) => { console.error(e); post({ type: 'error', id: data.id, kind: 'engine', message: String((e && e.message) || e) }); });
  }
};
