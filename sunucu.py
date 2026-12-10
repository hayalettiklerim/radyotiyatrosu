#!/usr/bin/env python3
"""Radyo Tiyatro yerel sunucusu: uygulamayı http://localhost üzerinden açar (Ahenk için gerekli).
İnternet gerekmez. COOP/COEP başlıkları sayesinde Ahenk birden çok işlemci çekirdeğiyle hızlı çalışır."""
import http.server, socketserver, os, sys, webbrowser, threading

KLASOR = os.path.dirname(os.path.abspath(__file__))
os.chdir(KLASOR)

class Isleyici(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
                      '.json': 'application/json', '.onnx': 'application/octet-stream', '.woff2': 'font/woff2'}
    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()
    def log_message(self, *a):
        pass

socketserver.TCPServer.allow_reuse_address = True
for port in range(8123, 8140):
    try:
        sunucu = socketserver.ThreadingTCPServer(('127.0.0.1', port), Isleyici)
        break
    except OSError:
        continue
else:
    sys.exit('Boş bağlantı noktası bulunamadı.')
adres = f'http://localhost:{port}/'
print(f'Radyo Tiyatro açık: {adres}\nKapatmak için bu pencereyi kapatın (ya da Ctrl+C).')
threading.Timer(0.8, lambda: webbrowser.open(adres)).start()
try:
    sunucu.serve_forever()
except KeyboardInterrupt:
    pass
