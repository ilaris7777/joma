"""Nirmon puhepalvelu Biisivisalle: matala suomalainen miesaani (Piper fi_FI-harri-medium).

Kaynnistyy automaattisesti Kaynnista.bat:sta, kun Asenna-aani.bat on ajettu kerran.
Kuuntelee vain omaa konetta (127.0.0.1:8643), ei verkkoa.
  GET  /tila  -> {"ok": true, "aani": "fi_FI-harri-medium"}
  POST /puhu  -> audio/wav (runko: yksi repliikki tavallisena UTF-8-tekstina, enintaan 600 merkkia)
"""
import io
import json
import re
import sys
import threading
import wave
from collections import OrderedDict
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from puhu import MODEL, Speaker  # noqa: E402  (paketin oma Piper-apuri)

PORT = 8643
MAX_CHARS = 600
CHUNK = 125  # puhu.py hyvaksyy enintaan 130 merkkia kerralla
ORIGINS = {'http://localhost:8642', 'http://127.0.0.1:8642', 'https://ilaris7777.github.io'}

speaker = None
cache = OrderedDict()
cache_lock = threading.Lock()


def chunks(text):
    """Pilkotaan pitka repliikki lauseiksi (ja tarvittaessa pilkkujen tai sanojen kohdalta)."""
    out = []
    for sent in re.split(r'(?<=[.!?\u2026])\s+', text):
        while len(sent) > CHUNK:
            cut = max(sent.rfind(', ', 0, CHUNK), sent.rfind(' ', 0, CHUNK))
            if cut < 20:
                cut = CHUNK
            out.append(sent[:cut + 1].strip())
            sent = sent[cut + 1:].strip()
        if sent:
            out.append(sent)
    return out


def synth(text):
    with cache_lock:
        if text in cache:
            cache.move_to_end(text)
            return cache[text]
    frames, params = [], None
    for part in chunks(text):
        with wave.open(io.BytesIO(speaker.wav(part)), 'rb') as f:
            params = f.getparams()
            if frames:  # lyhyt tauko lauseiden valiin
                frames.append(b'\0' * int(params.framerate * 0.16) * params.sampwidth)
            frames.append(f.readframes(f.getnframes()))
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as out:
        out.setparams(params)
        out.writeframes(b''.join(frames))
    data = buf.getvalue()
    with cache_lock:
        cache[text] = data
        while len(cache) > 80:
            cache.popitem(last=False)
    return data


class Handler(BaseHTTPRequestHandler):
    server_version = 'NirmoPuhe/1'

    def cors(self):
        origin = self.headers.get('Origin')
        if origin in ORIGINS:
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            self.send_header('Access-Control-Allow-Headers', 'Content-Type')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Max-Age', '600')

    def reply(self, code, body=b'', ctype='application/json'):
        self.send_response(code)
        self.cors()
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.reply(204)

    def do_GET(self):
        if self.path.split('?')[0] == '/tila':
            return self.reply(200, json.dumps({'ok': True, 'aani': MODEL.replace('.onnx', '')}).encode())
        self.reply(404)

    def do_POST(self):
        if self.path.split('?')[0] != '/puhu':
            return self.reply(404)
        try:
            n = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            n = -1
        if n <= 0 or n > MAX_CHARS * 4:
            return self.reply(413)
        text = ' '.join(self.rfile.read(n).decode('utf-8', 'replace').split())[:MAX_CHARS]
        if not text:
            return self.reply(400)
        try:
            data = synth(text)
        except Exception as err:  # puhe ei saa koskaan pysayttaa pelia
            print('Puhevirhe:', type(err).__name__, err, flush=True)
            return self.reply(500)
        self.reply(200, data, 'audio/wav')

    def log_message(self, *args):
        pass


def main():
    global speaker
    mallit = HERE / 'mallit'
    if not (mallit / MODEL).exists():
        print('Nirmon aanimallia ei loydy. Aja ensin nirmo\\puhe\\Asenna-aani.bat', flush=True)
        sys.exit(1)
    print('Ladataan Nirmon aanta...', flush=True)
    speaker = Speaker(mallit)
    synth('Terve.')  # lammitys, ensimmainen oikea repliikki tulee nopeammin
    try:
        httpd = ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
    except OSError:
        print('Nirmon puhepalvelu on jo kaynnissa.', flush=True)
        return
    print(f'Nirmon aani valmiina: http://127.0.0.1:{PORT}/tila  (sulje ikkuna lopettaaksesi)', flush=True)
    httpd.serve_forever()


if __name__ == '__main__':
    main()
