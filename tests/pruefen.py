#!/usr/bin/env python3
"""Tests der Fundkiste: startet die App in Chrome (ohne Fenster, mit Kamera-Attrappe) in mehreren iPhone-Größen."""
import concurrent.futures, functools, http.server, io, json, os, queue, shutil, subprocess, sys, tempfile, threading, time, zipfile

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
GROESSEN = [('iPhone klein', 375, 667), ('iPhone', 393, 852), ('iPhone groß', 430, 932)]
post = [queue.Queue() for _ in range(3 * len(GROESSEN))]; zips = {}

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()  # sonst täuscht der normale Browserspeicher „offline“ vor
    def do_GET(self):
        if self.path.startswith('/test?') or self.path.startswith('/rahmen?'):
            if self.path.startswith('/test?'):
                s = open(os.path.join(APP, 'index.html'), encoding='utf-8').read().replace('</body>', '<script src="tests/regeln.js"></script></body>')
            else:
                n, b, h, t = map(int, self.path.split('?')[1].split(','))
                s = f'<!DOCTYPE html><iframe src="/test?{n},{t}" width="{b}" height="{h}" style="border:0" allow="camera;microphone"></iframe>'
            b = s.encode(); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers(); self.wfile.write(b)
        else: super().do_GET()
    def do_POST(self):
        d = self.rfile.read(int(self.headers['Content-Length'])); n = int(self.path.split('?')[1])
        if self.path.startswith('/zip'): zips[n] = d
        else: post[n].put(json.loads(d))
        self.send_response(204); self.end_headers()

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=APP))
threading.Thread(target=srv.serve_forever, daemon=True).start()

def paket(n):
    try:
        z = zipfile.ZipFile(io.BytesIO(zips[n])); kaputt = z.testzip()
        if kaputt: return 'beschädigt: ' + kaputt
        namen = z.namelist()
        if any('..' in x or x.startswith('/') or set(x) & set('<>:"\\|?*') or x.count('/') > 2 for x in namen): return 'unsaubere Namen: ' + str(namen)
        funde = {x.split('/')[1] for x in namen if x.count('/') == 2}
        if len(funde) != 2: return 'Ordner: ' + str(funde)
        f1 = sorted(funde)[0]
        if 'Brief' not in f1: return 'Name des Funds fehlt im Ordner: ' + f1
        j = json.loads(z.read(next(x for x in namen if f1 in x and x.endswith('fund.json'))))
        if len(j['fotos']) != 3 or len(j['ton']) < 3 or not j['noch_klaeren']: return 'fund.json unvollständig: ' + json.dumps(j)
        if j['fotos'][1]['rueckseite_von'] != j['fotos'][0]['datei'] or j['fotos'][0]['rueckseite_von'] or 'Rueckseite' not in j['fotos'][1]['datei'] or j['ton'][0]['mikrofon'] != 'verstaerkt': return 'Rückseite oder Mikrofon fehlt: ' + json.dumps(j)
        for e in j['fotos'] + j['ton']:
            if not any(x.endswith(f1 + '/' + e['datei']) for x in namen): return 'fehlt: ' + e['datei']
        if not all(e.get('sekunde_im_ton') is not None and e.get('waehrend_ton') for e in j['fotos'][:2]): return 'Zeitbezug Foto zu Ton fehlt'
    except Exception as e: return repr(e)
    return ''

def lauf(nr):
    teil, n = divmod(nr, len(GROESSEN)); _, b, h = GROESSEN[n]; prof = tempfile.mkdtemp()
    p = subprocess.Popen([CHROME, '--headless=new', '--no-first-run', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
                          f'--user-data-dir={prof}', '--window-size=1000,1100', f'http://127.0.0.1:{srv.server_port}/rahmen?{n},{b},{h},{teil}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try: return post[nr].get(timeout=150) + ([] if teil else [('Paket: entpackbar, Ordner pro Fund, alles drin', paket(n))])
    except queue.Empty: return [('Tests laufen', 'keine Antwort aus dem Browser')]
    finally: p.terminate(); p.wait(); shutil.rmtree(prof, ignore_errors=True)

def offline():
    """Einmal mit Netz öffnen, dann den Server abschalten: Die App muss starten und das auch ehrlich sagen."""
    s2 = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=APP)); threading.Thread(target=s2.serve_forever, daemon=True).start()
    prof = tempfile.mkdtemp(); url = f'http://127.0.0.1:{s2.server_port}/'; ruf = [CHROME, '--headless=new', '--no-first-run', f'--user-data-dir={prof}']
    try:
        p = subprocess.Popen(ruf + ['--remote-debugging-port=0', url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(12); p.terminate(); p.wait(); s2.shutdown(); s2.server_close()
        t = subprocess.run(ruf + ['--virtual-time-budget=5000', '--dump-dom', url], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=60).stdout.decode()
        if 'id="neuerBesuch"' not in t: return 'startet ohne Netz nicht'
        return '' if 'Bereit für offline.' in t else 'startet, zeigt aber: ' + t.split('id="offline">')[1].split('<')[0]
    finally: shutil.rmtree(prof, ignore_errors=True)

if __name__ == '__main__':
    rot = anzahl = 0
    # Alle Läufe gleichzeitig, jeder mit eigenem Chrome-Profil
    with concurrent.futures.ThreadPoolExecutor(5) as pool: off = pool.submit(offline); laeufe = list(pool.map(lauf, range(3 * len(GROESSEN)))); f = off.result()
    anzahl += 1; rot += bool(f); print(('  ROT   ' if f else '  grün  ') + 'Startet ohne Internet' + (f'\n          {f}' if f else ''))
    for i, (name, b, h) in enumerate(GROESSEN):
        print(f'\n{name} ({b} x {h})')
        for t, f in laeufe[i] + laeufe[i + len(GROESSEN)] + laeufe[i + 2 * len(GROESSEN)]:
            anzahl += 1; rot += bool(f); print(('  ROT   ' if f else '  grün  ') + t + (f'\n          {f}' if f else ''))
    print(f'\n{anzahl} Tests, {rot} rot'); sys.exit(1 if rot else 0)
