'use strict';
/* Ton und Kamera. Der Ton wird alle zwei Sekunden gespeichert, damit bei einem Absturz fast nichts fehlt. */
(() => {
  const $ = s => document.querySelector(s), S = FK.S;
  let strom, rek, wache, ac, messer, beginn = 0, fund, mitKamera, aktiv = false, pause = false, kameras = [], kamera = '', arbeit = Promise.resolve(), neustart, uhr;
  FK.strom = () => strom; FK.nimmtAuf = () => aktiv;

  const lage = (l, text) => { const e = $('#lage'); e.dataset.lage = l; e.textContent = text; };
  const min = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const ton = () => strom && strom.getAudioTracks()[0];
  const lebt = () => { const t = ton(); return !!(t && t.readyState === 'live' && !t.muted && rek && rek.state === 'recording'); };
  const zeig = () => { if (!aktiv) return; if (lebt()) lage('laeuft', 'Ton läuft ' + min((Date.now() - beginn) / 1000)); else lage('steht', pause ? 'Ton pausiert' : 'Ton steht'); };

  async function oeffne() {
    const video = !mitKamera ? false : { ...(kamera ? { deviceId: { exact: kamera } } : { facingMode: { ideal: 'environment' } }), width: { ideal: 4032 }, height: { ideal: 3024 } };
    const audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: true };
    try { strom = await navigator.mediaDevices.getUserMedia({ audio, video }); }
    catch (e) { if (!kamera) throw e; kamera = ''; strom = await navigator.mediaDevices.getUserMedia({ audio, video: { facingMode: { ideal: 'environment' } } }); }
    if (mitKamera) {
      $('#bild').srcObject = strom; $('#bild').play().catch(() => {});
      kameras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && !/front|vorder|facetime|truedepth/i.test(d.label));
      $('#objektiv').disabled = kameras.length < 2;
    }
  }
  function starteTon() {
    const typ = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const r = rek = new MediaRecorder(new MediaStream([ton()]), { mimeType: typ, audioBitsPerSecond: 96000 }), id = S.id(), start = beginn = Date.now(), f = fund.id; let nr = 0;
    r.fertig = new Promise(res => {
      r.onstop = () => res(arbeit);
      r.ondataavailable = e => { if (!e.data.size) return; const x = { id: `${id}-${String(nr).padStart(6, '0')}`, fund: f, aufnahme: id, nr: nr++, start, zeit: Date.now(), typ: r.mimeType || typ, blob: e.data };
        arbeit = arbeit.then(() => S.put('ton', x)).catch(() => FK.melde('Ton nicht gespeichert. Ist der Speicher voll?')); };
    });
    r.onerror = () => FK.nachsehen(); r.start(2000);
    const t = ton(); t.onended = () => FK.nachsehen(); t.onmute = zeig; t.onunmute = zeig;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const q = ac.createMediaStreamSource(strom); messer = ac.createAnalyser(); messer.fftSize = 512; q.connect(messer); } catch { messer = null; }
    zeig();
  }
  async function halt() {
    if (rek) { const r = rek; if (r.state !== 'inactive') r.stop(); await Promise.race([r.fertig, new Promise(x => setTimeout(x, 3000))]); rek = null; }
    if (strom) { strom.getTracks().forEach(t => { t.onended = null; t.stop(); }); strom = null; } $('#bild').srcObject = null;
  }
  const bleibWach = async () => { try { wache = await navigator.wakeLock.request('screen'); } catch {} };
  const starte = async () => { await oeffne(); starteTon(); };

  FK.beginne = async (f, kameraAn) => {
    fund = f; mitKamera = kameraAn; aktiv = true; pause = false; lage('aus', 'Startet …');
    $('#bild').hidden = $('#kameraReihe').hidden = !kameraAn; $('#zuhoeren').hidden = kameraAn;
    try { await starte(); } catch (e) { await halt(); aktiv = false; throw e; }
    bleibWach(); clearInterval(uhr);
    uhr = setInterval(() => { zeig(); let p = 0; if (messer && lebt()) { const d = new Uint8Array(messer.fftSize); messer.getByteTimeDomainData(d); p = Math.min(1, Math.max(...d.map(x => Math.abs(x - 128))) / 50); } $('#pegel').value = p; }, 200);
  };
  FK.beende = async () => { await fotoLauf.catch(() => {}); aktiv = false; clearInterval(uhr); if (neustart) await neustart.catch(() => {}); await halt(); await arbeit; try { wache && wache.release(); } catch {} wache = null; lage('aus', ''); };
  /* Steht der Ton, obwohl er laufen sollte, beginnt im selben Fund eine neue Aufnahme. */
  FK.nachsehen = () => {
    if (!aktiv || pause || neustart || lebt()) return neustart || Promise.resolve(); zeig();
    neustart = (async () => { try { await halt(); if (aktiv) { await starte(); FK.melde('Der Ton war unterbrochen und läuft jetzt wieder.'); } } catch { zeig(); FK.melde('Der Ton steht. Tippe auf „Fertig“ und öffne den Fund mit „Ergänzen“ neu.'); } })();
    return neustart.finally(() => { neustart = null; });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && aktiv && !pause) { bleibWach(); setTimeout(FK.nachsehen, 1200); } });

  const masse = async blob => { const u = URL.createObjectURL(blob), i = new Image(); try { i.src = u; await i.decode(); return [i.naturalWidth, i.naturalHeight]; } catch { return [0, 0]; } finally { URL.revokeObjectURL(u); } };
  const mitFrist = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(Error('zu langsam')), ms))]);
  async function sichere(blob, zeit, weg) {
    const [breite, hoehe] = await masse(blob);
    try { await S.put('fotos', { id: S.id(), fund: fund.id, zeit, weg, breite, hoehe, blob }); } catch { FK.melde('Foto nicht gespeichert. Ist der Speicher voll?'); return; }
    await FK.zaehle(); $('#zahlFotos').textContent += breite ? `, zuletzt ${(breite * hoehe / 1e6).toFixed(1).replace('.', ',')} Megapixel` : '';
  }
  let fotoLauf = Promise.resolve();
  FK.foto = () => fotoLauf = pause && !lebt() ? FK.besteQualitaetEnde() : macheFoto();
  const macheFoto = async () => {
    const zeit = Date.now(), spur = strom && strom.getVideoTracks()[0]; let blob, weg = 'foto'; if (!spur) return;
    $('#blitz').classList.remove('an'); void $('#blitz').offsetWidth; $('#blitz').classList.add('an');
    try {
      const ic = new ImageCapture(spur); let wahl;
      try { const c = await mitFrist(ic.getPhotoCapabilities(), 2000); wahl = { imageWidth: c.imageWidth.max, imageHeight: c.imageHeight.max }; } catch {}
      try { blob = await mitFrist(ic.takePhoto(wahl), 8000); } catch (e) { if (!wahl) throw e; blob = await mitFrist(ic.takePhoto(), 8000); }
    } catch {
      weg = 'videobild'; const v = $('#bild'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      if (c.width) { c.getContext('2d').drawImage(v, 0, 0); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); }
    }
    if (blob) await sichere(blob, zeit, weg); else FK.melde('Das Foto hat nicht geklappt. Bitte noch einmal.');
    FK.nachsehen();
  };
  FK.besteQualitaetStart = async () => { pause = true; zeig(); await halt(); zeig(); };
  FK.besteQualitaetEnde = async datei => {
    if (datei) await sichere(datei, Date.now(), 'iphone');
    if (!pause) return; pause = false; if (aktiv && !lebt()) { try { await halt(); await starte(); } catch { zeig(); FK.melde('Der Ton steht. Tippe auf „Fertig“ und öffne den Fund mit „Ergänzen“ neu.'); } }
  };
  FK.objektiv = async () => {
    const jetzt = strom && strom.getVideoTracks()[0].getSettings().deviceId, i = kameras.findIndex(k => k.deviceId === jetzt), k = kameras[(i + 1) % kameras.length]; if (!k) return;
    kamera = k.deviceId; pause = true; try { await halt(); await starte(); } finally { pause = false; zeig(); } $('#zahlFotos').textContent = k.label;
  };
})();
