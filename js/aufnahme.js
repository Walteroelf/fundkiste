'use strict';
/* Ton und Kamera. Der Ton wird alle zwei Sekunden gespeichert, damit bei einem Absturz fast nichts fehlt. */
(() => {
  const $ = s => document.querySelector(s), S = FK.S;
  let strom, rek, wache, ac, messer, beginn = 0, fund, mitKamera, mitTon = true, aktiv = false, pause = false, kameras = [], kamera = '', arbeit = Promise.resolve(), neustart, uhr;
  FK.strom = () => strom; FK.nimmtAuf = () => aktiv; FK.tonLaeuft = () => aktiv && mitTon && lebt();

  const lage = (l, text) => { const e = $('#lage'); e.dataset.lage = l; e.textContent = text; $('#ansichtLage').textContent = text; };
  const min = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const ton = () => strom && strom.getAudioTracks()[0];
  /* Bei „Nur Fotos“ wird das Mikrofon gar nicht erst geöffnet, dann zählt nur die Kamera. */
  const lebt = () => { if (!mitTon) { const v = strom && strom.getVideoTracks()[0]; return !!(v && v.readyState === 'live'); } const t = ton(); return !!(t && t.readyState === 'live' && !t.muted && rek && rek.state === 'recording'); };
  /* Lautstärke in Dezibel. Gemessen am iPhone: normal Sprache um -58, Stille -87; verstärkt Sprache um -27, Stille -60. */
  FK.LEISE_NACH = 75; const stufe = () => FK.verstaerkt() ? { leise: -48, von: -62, bis: -18 } : { leise: -66, von: -82, bis: -42 }; let verlauf = [];
  FK.zuLeise = (werte, noetig) => werte.length >= noetig && werte.slice(-noetig).every(w => w < stufe().leise);
  FK.pegelDb = () => { if (!messer) return NaN; const d = new Float32Array(messer.fftSize); messer.getFloatTimeDomainData(d); return Math.max(-100, 10 * Math.log10(d.reduce((s, x) => s + x * x, 0) / d.length + 1e-10)); };
  FK.verstaerkt = neu => { if (neu !== undefined) try { localStorage.setItem('mikrofon', neu ? 'verstaerkt' : 'normal'); } catch {} try { return localStorage.getItem('mikrofon') !== 'normal'; } catch { return true; } };
  const zeig = () => { if (!aktiv) return; if (!mitTon) lage(lebt() || pause ? 'ohne' : 'steht', lebt() || pause ? 'Ohne Ton' : 'Kamera steht'); else if (lebt()) lage('laeuft', 'Ton läuft ' + min((Date.now() - beginn) / 1000)); else lage('steht', pause ? 'Ton pausiert' : 'Ton steht'); };

  async function oeffne() {
    const video = !mitKamera ? false : { ...(kamera ? { deviceId: { exact: kamera } } : { facingMode: { ideal: 'environment' } }), width: { ideal: 4032 }, height: { ideal: 3024 } };
    const v = FK.verstaerkt(), audio = mitTon && { echoCancellation: v, noiseSuppression: v, autoGainControl: true };
    try { strom = await navigator.mediaDevices.getUserMedia({ audio, video }); }
    catch (e) { if (!kamera) throw e; kamera = ''; strom = await navigator.mediaDevices.getUserMedia({ audio, video: { facingMode: { ideal: 'environment' } } }); }
    if (mitKamera) {
      $('#bild').srcObject = strom; $('#bild').play().catch(() => {});
      kameras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && !/front|vorder|facetime|truedepth/i.test(d.label));
      try { localStorage.setItem('objektive', JSON.stringify(kameras.map(k => k.label).filter(Boolean))); } catch {}
      const w = kameras.find(k => k.label && k.label === FK.objektivName()), spur = strom.getVideoTracks()[0];
      if (w && spur && spur.getSettings().deviceId !== w.deviceId && !kamera) { kamera = w.deviceId; strom.getTracks().forEach(t => t.stop()); await oeffne(); }
    }
  }
  /* Was die Kamera kann, wird gleich beim Öffnen erfragt, nicht erst beim Auslösen. */
  let faehig = null;
  const frageKamera = () => { const spur = strom && strom.getVideoTracks()[0]; if (!spur) return; let p; try { p = new ImageCapture(spur).getPhotoCapabilities(); } catch (e) { p = Promise.reject(e); } p.catch(() => { if (faehig && faehig.spur === spur) faehig = null; }); faehig = { spur, p }; };
  const machBild = async spur => {
    const ic = new ImageCapture(spur); let wahl; if (!faehig || faehig.spur !== spur) frageKamera();
    try { const c = await mitFrist(faehig.p, 2000); wahl = { imageWidth: c.imageWidth.max, imageHeight: c.imageHeight.max }; } catch {}
    try { return await mitFrist(ic.takePhoto(wahl), 8000); } catch (e) { if (!wahl) throw e; return mitFrist(ic.takePhoto(), 8000); }
  };
  const hoerZu = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const q = ac.createMediaStreamSource(strom); messer = ac.createAnalyser(); messer.fftSize = 4096; q.connect(messer); } catch { messer = null; } };
  function starteTon() {
    const typ = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
    const r = rek = new MediaRecorder(new MediaStream([ton()]), { mimeType: typ, audioBitsPerSecond: 96000 }), id = S.id(), start = beginn = Date.now(), f = fund.id, mikrofon = FK.verstaerkt() ? 'verstaerkt' : 'normal'; verlauf = []; let nr = 0;
    r.fertig = new Promise(res => {
      r.onstop = () => res(arbeit);
      r.ondataavailable = e => { if (!e.data.size) return; const x = { id: `${id}-${String(nr).padStart(6, '0')}`, fund: f, aufnahme: id, nr: nr++, start, zeit: Date.now(), typ: r.mimeType || typ, mikrofon, blob: e.data };
        arbeit = arbeit.then(() => S.put('ton', x)).catch(() => FK.melde('Ton nicht gespeichert. Ist der Speicher voll?')); };
    });
    r.onerror = () => FK.nachsehen(); r.start(2000);
    const t = ton(); t.onended = () => FK.nachsehen(); t.onmute = zeig; t.onunmute = zeig;
    hoerZu(); zeig();
  }
  async function halt() {
    if (rek) { const r = rek; if (r.state !== 'inactive') r.stop(); await Promise.race([r.fertig, new Promise(x => setTimeout(x, 3000))]); rek = null; }
    if (strom) { strom.getTracks().forEach(t => { t.onended = null; t.stop(); }); strom = null; } $('#bild').srcObject = null;
  }
  const bleibWach = async () => { try { wache = await navigator.wakeLock.request('screen'); } catch {} };
  const starte = async () => { await oeffne(); if (mitKamera) frageKamera(); if (mitTon) starteTon(); else { strom.getVideoTracks()[0].onended = () => FK.nachsehen(); zeig(); } };
  const stehtText = () => (mitTon ? 'Der Ton' : 'Die Kamera') + ' steht. Tippe auf „Fertig“ und öffne den Eintrag mit „Ergänzen“ neu.';

  FK.beginne = async (f, kameraAn, tonAn = true) => {
    fund = f; mitKamera = kameraAn; mitTon = tonAn; $('#pegel').hidden = !tonAn; aktiv = true; pause = false; lage('aus', 'Startet …');
    kamera = ''; for (const s of ['#bild', '#kameraReihe']) $(s).hidden = !kameraAn; $('#leise').hidden = true; rueck(false); $('#zuhoeren').hidden = kameraAn;
    try { await starte(); } catch (e) { await halt(); aktiv = false; throw e; }
    bleibWach(); clearInterval(uhr);
    uhr = setInterval(() => { zeig(); const db = mitTon && lebt() ? FK.pegelDb() : NaN;
      if (Number.isFinite(db)) { verlauf.push(db); if (verlauf.length > 400) verlauf.splice(0, 200); } $('#pegel').value = Number.isFinite(db) ? Math.max(0, Math.min(1, (db - stufe().von) / (stufe().bis - stufe().von))) : 0;
      $('#leise').hidden = !mitTon || !lebt() || !FK.zuLeise(verlauf, FK.LEISE_NACH);
    }, 200);
  };
  FK.beende = async () => { await fotoLauf.catch(() => {}); aktiv = false; clearInterval(uhr); if (neustart) await neustart.catch(() => {}); await halt(); await arbeit; try { wache && wache.release(); } catch {} wache = null; lage('aus', ''); };
  /* Steht der Ton, obwohl er laufen sollte, beginnt im selben Fund eine neue Aufnahme. */
  FK.nachsehen = () => {
    if (!aktiv || pause || neustart || lebt()) return neustart || Promise.resolve(); zeig();
    neustart = (async () => { try { await halt(); if (aktiv) { await starte(); FK.melde((mitTon ? 'Der Ton' : 'Die Kamera') + ' war unterbrochen und läuft jetzt wieder.'); } } catch { zeig(); FK.melde(stehtText()); } })();
    return neustart.finally(() => { neustart = null; });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && aktiv && !pause) { bleibWach(); setTimeout(FK.nachsehen, 1200); } });

  /* Größe aus dem Dateikopf (JPEG, PNG): Das ganze Bild zu öffnen dauert am iPhone zu lange. null = nicht erkannt */
  FK.kopfMasse = async blob => {
    try {
      const d = new DataView(await blob.slice(0, 524288).arrayBuffer()); if (d.getUint32(0) === 0x89504E47) return [d.getUint32(16), d.getUint32(20)]; if (d.getUint16(0) !== 0xFFD8) return null;
      for (let p = 2, quer = false; ;) {
        const m = d.getUint16(p), n = d.getUint16(p + 2); if (m < 0xFF01) return null; if (m === 0xFFFF) { p++; continue; }
        if (m === 0xFFE1 && d.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = d.getUint16(t) === 0x4949, v = t + d.getUint32(t + 4, le); for (let i = 0; i < d.getUint16(v, le); i++) if (d.getUint16(v + 2 + i * 12, le) === 0x112) quer = d.getUint16(v + 10 + i * 12, le) > 4; }
        if (m >= 0xFFC0 && m <= 0xFFCF && ![0xFFC4, 0xFFC8, 0xFFCC].includes(m)) { const h = d.getUint16(p + 5), b = d.getUint16(p + 7); return !b || !h ? null : quer ? [h, b] : [b, h]; }
        p += 2 + n;
      }
    } catch { return null; }
  };
  const masse = async blob => { const kopf = await FK.kopfMasse(blob); if (kopf) return kopf; const u = URL.createObjectURL(blob), i = new Image(); try { i.src = u; await i.decode(); return [i.naturalWidth, i.naturalHeight]; } catch { return [0, 0]; } finally { URL.revokeObjectURL(u); } };
  const mitFrist = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(Error('zu langsam')), ms))]);
  FK.zeigSeite = (knopf, hinten) => { knopf.setAttribute('aria-pressed', !!hinten); knopf.textContent = hinten ? 'Rückseite' : 'Vorderseite'; };
  let istRueck = false; const rueck = b => { istRueck = b; FK.zeigSeite($('#rueckseite'), b); }; FK.rueckseite = () => rueck(!istRueck);
  async function sichere(blob, zeit, weg) {
    const [breite, hoehe] = await masse(blob);
    const foto = { id: S.id(), fund: fund.id, zeit, weg, breite, hoehe, rueckseite: istRueck, blob };
    try { await S.put('fotos', foto); } catch { FK.melde('Foto nicht gespeichert. Ist der Speicher voll?'); return false; }
    rueck(false); FK.zeigLetztes(foto); await FK.zaehle(); $('#zahlFotos').textContent += breite ? `, zuletzt ${(breite * hoehe / 1e6).toFixed(1).replace('.', ',')} Megapixel` : ''; return true;
  }
  /* Kamerabild als sofortige Vorschau, bis das echte Foto da ist */
  const schnellbild = () => { const v = $('#bild'), f = 300 / Math.max(v.videoWidth, v.videoHeight, 1), c = document.createElement('canvas'); if (!v.videoWidth) return; c.width = v.videoWidth * f; c.height = v.videoHeight * f; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const nr = ++schnellNr; c.toBlob(b => { if (b && nr === schnellNr) FK.zeigVorab(b); }, 'image/jpeg', .8); };
  let schnellNr = 0, fotoLauf = Promise.resolve(); FK.fotoFertig = () => fotoLauf.catch(() => {});
  FK.foto = () => fotoLauf = pause && !lebt() ? FK.besteQualitaetEnde() : macheFoto();
  const macheFoto = async () => {
    const zeit = Date.now(), spur = strom && strom.getVideoTracks()[0]; let blob, weg = 'foto'; if (!spur) return;
    $('#blitz').classList.remove('an'); void $('#blitz').offsetWidth; $('#blitz').classList.add('an'); try { schnellbild(); } catch { /* nur Vorschau */ }
    try { blob = await machBild(spur); } catch {
      weg = 'videobild'; const v = $('#bild'), c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      if (c.width) { c.getContext('2d').drawImage(v, 0, 0); blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); }
    }
    let da = false; if (blob) da = await sichere(blob, zeit, weg); else FK.melde('Das Foto hat nicht geklappt. Bitte noch einmal.');
    schnellNr++; if (!da) await FK.keinFoto();
    FK.nachsehen();
  };
  FK.besteQualitaetStart = async () => { pause = true; zeig(); await halt(); zeig(); };
  FK.besteQualitaetEnde = async datei => {
    if (datei) await sichere(datei, Date.now(), 'iphone');
    if (!pause) return; pause = false; if (aktiv && !lebt()) { try { await halt(); await starte(); } catch { zeig(); FK.melde(stehtText()); } }
  };
  const lies = (k, sonst) => { try { return localStorage.getItem(k) || sonst; } catch { return sonst; } };
  FK.objektivName = () => lies('objektiv', '');
  /* Reihum: automatisch, dann jedes Objektiv, das die Kamera gemeldet hat. */
  FK.objektiv = () => { let l = []; try { l = JSON.parse(lies('objektive', '[]')); } catch {} const alle = ['', ...l], n = alle[(alle.indexOf(FK.objektivName()) + 1) % alle.length]; try { localStorage.setItem('objektiv', n); } catch {} };
  /* Probe für die Einstellungen: Foto und drei Sekunden Ton, nichts davon wird gespeichert. */
  FK.probeGeraete = async () => {
    const e = { kamera: '', ton: '', sekunden: 0, megapixel: 0 }; if (aktiv) throw Error('Aufnahme läuft'); mitKamera = mitTon = true; kamera = '';
    try {
      await oeffne(); frageKamera(); hoerZu(); const teile = [], r = new MediaRecorder(new MediaStream([ton()])), fertig = new Promise(x => { r.onstop = x; }); r.ondataavailable = x => { if (x.data.size) teile.push(x.data); }; r.start(); let laut = -100;
      for (let i = 0; i < 30; i++) { await new Promise(x => setTimeout(x, 100)); const db = FK.pegelDb(); if (db > laut) laut = db; }
      r.stop(); await mitFrist(fertig, 3000).catch(() => {}); e.ton = !teile.length ? 'keine Aufnahme' : laut < stufe().leise ? 'kaum etwas zu hören' : '';
      const t = Date.now(); try { const b = await machBild(strom.getVideoTracks()[0]), m = await masse(b); e.sekunden = (Date.now() - t) / 1000; e.megapixel = m[0] * m[1] / 1e6; if (!e.megapixel) e.kamera = 'kein Foto'; } catch { e.kamera = 'kein Foto'; }
    } catch (x) { e.kamera = e.ton = x.name === 'NotAllowedError' ? 'nicht erlaubt' : 'startet nicht'; } finally { await halt(); messer = null; }
    return e;
  };
  FK.merkeSeite = hinten => rueck(!!hinten);
})();
