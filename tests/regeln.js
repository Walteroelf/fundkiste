'use strict';
/* Bedient die App wie ein Mensch: antippen, warten, nachsehen. Kamera und Mikrofon sind Attrappen von Chrome. */
(async () => {
  const erg = [], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const bis = async (f, was, ms = 9000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw Error('wartet vergeblich: ' + was); await warte(60); } };
  const test = async (n, f) => { try { await f(); erg.push([n, '']); } catch (e) { erg.push([n, String(e.message || e)]); } };
  const ok = (b, m) => { if (!b) throw Error(m); };
  const sicht = s => { const e = $(s); return !!e && e.getClientRects().length > 0; };
  const tippe = async s => { await bis(() => sicht(s) && !$(s).disabled, s); $(s).click(); };
  const alle = store => new Promise((res, rej) => { const o = indexedDB.open('fundkiste'); o.onerror = () => rej(o.error);
    o.onsuccess = () => { if (!o.result.objectStoreNames.contains(store)) { o.result.close(); return rej(Error('Speicher fehlt: ' + store)); } const r = o.result.transaction(store).objectStore(store).getAll(); r.onsuccess = () => { o.result.close(); res(r.result); }; r.onerror = () => rej(r.error); }; });
  const passt = wo => { const b = document.documentElement;
    ok(b.scrollWidth <= innerWidth, wo + ': ragt seitlich heraus');
    for (const e of $$('button, label.knopf, input[type=text]')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect();
      ok(r.height >= 47.5 && r.width >= 47.5, `${wo}: „${e.textContent.trim() || e.id}“ nur ${Math.round(r.width)} x ${Math.round(r.height)}`);
      ok(r.left >= 0 && r.right <= innerWidth + .5, `${wo}: „${e.textContent.trim() || e.id}“ abgeschnitten`); } };
  const eintrag = async s => { await tippe('#neuerEintrag'); await tippe(s); };
  const n = +location.search.slice(1);

  await test('Verbindung nach außen ist verboten', async () => {
    const c = $('meta[http-equiv="Content-Security-Policy"]').content;
    ok(/default-src 'self'/.test(c) && /connect-src 'self'/.test(c) && !/https?:|\*/.test(c), c);
    let zu = false; try { await fetch('http://localhost:9/'); } catch { zu = true; } ok(zu, 'fremde Adresse erreichbar');
  });
  await test('Besuch anlegen, Name bleibt Text', async () => {
    passt('Start'); await tippe('#neuerBesuch'); await bis(() => sicht('#besuchName'), 'Eingabe'); passt('Neuer Besuch');
    $('#besuchName').value = '<img src=x onerror=window.BOESE=1> Küche/Süd'; await tippe('#besuchAnlegen');
    await bis(() => sicht('#neuerEintrag'), 'Besuch'); await warte(200);
    ok(!window.BOESE && !$('#besuch img[src="x"]'), 'Eingabe wurde ausgeführt'); ok($('#besuchTitel').textContent.includes('<img'), 'Name fehlt'); passt('Besuch leer');
  });
  await test('Neue Familie und Neuer Eintrag: richtige Namen, Auswahl legt erst beim Wählen an', async () => {
    ok($('#neuerBesuch').textContent === 'Neue Familie', $('#neuerBesuch').textContent); ok($('#neuerEintrag').textContent.trim() === 'Neuer Eintrag', 'Knopf');
    await tippe('#neuerEintrag'); await bis(() => $('#wahl').open, 'Auswahl'); passt('Auswahl');
    const t = $$('#wahl button').map(k => k.textContent.trim()).join(); ok(t === 'Foto,Foto mit Tonaufnahme,Nur erzählen,Abbrechen', t);
    await tippe('#wahlZu'); ok(!$('#wahl').open && !(await alle('funde')).length, 'Abbrechen legt etwas an');
    const sichtbar = document.body.textContent; ok(!/Besuch|\bFund\b|Funde/.test(sichtbar.split('(async')[0]), 'altes Wort: ' + (sichtbar.match(/.{20}(Besuch|\bFund\b|Funde).{20}/) || [''])[0]);
  });
  await test('Neuer Fund: Ton läuft sofort, Kamera ist offen', async () => {
    await eintrag('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Aufnahme'); await bis(() => $('#bild').videoWidth > 0, 'Kamerabild'); await warte(300); passt('Aufnahme');
    const a = $('#ausloeser').getBoundingClientRect(); ok(a.bottom <= innerHeight && a.top > 0, 'Auslöser nicht sichtbar'); const f = $('#fertig').getBoundingClientRect(); ok(f.bottom <= innerHeight, 'Fertig nicht sichtbar');
  });
  await test('Zwei Fotos, Ton läuft als eine Aufnahme durch, alles schon vor „Fertig“ gespeichert', async () => {
    await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 1, 'Foto 1');
    await bis(() => sicht('#letztes') && $('#letztes img').naturalWidth > 0, 'kleines Bild'); passt('Aufnahme mit Bild');
    ok($('#rueckseite').textContent === 'Vorderseite', 'vorher: ' + $('#rueckseite').textContent); await tippe('#rueckseite'); ok($('#rueckseite').getAttribute('aria-pressed') === 'true' && $('#rueckseite').textContent === 'Rückseite', 'Rückseite nicht an');
    await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 2, 'Foto 2');
    const rs = (await alle('fotos')).sort((a, b) => a.zeit - b.zeit).map(x => !!x.rueckseite); ok(!rs[0] && rs[1], 'Rückseite falsch: ' + rs); await bis(() => $('#rueckseite').getAttribute('aria-pressed') === 'false', 'Rückseite bleibt an'); ok($('#rueckseite').textContent === 'Vorderseite', 'danach: ' + $('#rueckseite').textContent);
    const ton = await bis(async () => { const t = await alle('ton'); return t.length > 1 && t; }, 'Ton im Speicher');
    ok(new Set(ton.map(t => t.aufnahme)).size === 1, 'Ton zerfiel in mehrere Aufnahmen'); ok(ton.every(t => t.blob.size > 0), 'leere Tonstücke');
    const f = await alle('fotos'); ok(f.every(x => x.blob.size > 1000 && x.breite > 0 && x.weg === 'foto'), JSON.stringify(f.map(x => [x.blob.size, x.breite, x.weg])));
    ok($('#zahlFotos').textContent.includes('2'), 'Zähler: ' + $('#zahlFotos').textContent);
  });
  await test('Letztes Foto groß ansehen, Ton läuft weiter', async () => {
    const r = FK.strom(); await tippe('#letztes'); await bis(() => $('#lupe').open && $('#lupe img').naturalWidth > 0, 'große Ansicht'); passt('Lupe'); await tippe('#lupeZu'); ok(!$('#lupe').open && FK.strom() === r && $('#lage').dataset.lage === 'laeuft', 'Ton gestört');
  });
  await test('Art des Funds mit einem Tipp, zweiter Tipp nimmt sie zurück', async () => {
    const art = async () => (await alle('funde'))[0].art || ''; await tippe('#arten [data-art=Urkunde]'); await bis(async () => await art() === 'Urkunde', 'Urkunde');
    await tippe('#arten [data-art=Urkunde]'); await bis(async () => await art() === '', 'zurückgenommen'); await tippe('#arten [data-art=Brief]'); await bis(async () => await art() === 'Brief', 'Brief');
  });
  await test('Leiser Ton: Warnung kommt und geht', async () => {
    ok(FK.verstaerkt() === true, 'verstärkt ist nicht Standard');
    ok(FK.zuLeise([-60, -58, -55], 3) && !FK.zuLeise([-60, -30, -58], 3) && !FK.zuLeise([-60, -60], 3), 'Regel verstärkt falsch');
    FK.verstaerkt(false); const normal = FK.zuLeise([-80, -75, -70], 3) && !FK.zuLeise([-80, -55, -70], 3); FK.verstaerkt(true); ok(normal, 'Regel normal falsch');
    const alt = FK.pegelDb, n = FK.LEISE_NACH; try { FK.LEISE_NACH = 5; FK.pegelDb = () => -58; await bis(() => sicht('#leise'), 'Warnung'); passt('Leise'); FK.pegelDb = () => -30; await bis(() => !sicht('#leise'), 'Warnung weg'); } finally { FK.pegelDb = alt; FK.LEISE_NACH = n; }
    ok(Number.isFinite(FK.pegelDb()), 'Pegel wird nicht gemessen');
  });
  await test('Ton bricht ab: ehrliche Anzeige, dann neue Aufnahme im selben Fund', async () => {
    FK.strom().getAudioTracks()[0].stop(); await FK.nachsehen(); await bis(() => $('#lage').dataset.lage === 'laeuft', 'läuft wieder');
    await bis(async () => new Set((await alle('ton')).map(t => t.aufnahme)).size === 2, 'zweite Aufnahme'); ok((await alle('funde')).length === 1, 'neuer Fund statt demselben');
  });
  await test('„Beste Qualität“: Foto unverändert, danach läuft der Ton wieder', async () => {
    const d = new Uint8Array(await (await fetch('icons/icon-180.png')).arrayBuffer());
    const vorher = new Set((await alle('ton')).map(t => t.aufnahme)).size;
    await FK.besteQualitaetStart(); ok($('#lage').dataset.lage !== 'laeuft', 'zeigt „läuft“, obwohl der Ton steht');
    const dt = new DataTransfer(); dt.items.add(new File([d], 'IMG_1.png', { type: 'image/png' })); $('#besteDatei').files = dt.files; $('#besteDatei').dispatchEvent(new Event('change'));
    const f = await bis(async () => (await alle('fotos')).find(x => x.weg === 'iphone'), 'Foto'); const b = new Uint8Array(await f.blob.arrayBuffer());
    ok(b.length === d.length && b.every((x, i) => x === d[i]), 'Foto verändert'); ok(f.breite === 180, 'Größe falsch');
    await bis(() => $('#lage').dataset.lage === 'laeuft', 'Ton wieder an'); await bis(async () => new Set((await alle('ton')).map(t => t.aufnahme)).size > vorher, 'neue Aufnahme');
  });
  await test('Nach „Beste Qualität“ ohne Foto: Auslöser bringt den Ton zurück', async () => {
    await FK.besteQualitaetStart(); const v = (await alle('fotos')).length; await tippe('#ausloeser');
    await bis(() => $('#lage').dataset.lage === 'laeuft', 'Ton wieder an'); ok((await alle('fotos')).length === v, 'unerwartetes Foto'); await bis(() => !$('#ausloeser').disabled, 'Auslöser frei');
  });
  await test('„Fertig“ mitten im Foto: Foto geht nicht verloren', async () => {
    const alt = ImageCapture.prototype.takePhoto, v = (await alle('fotos')).length; ImageCapture.prototype.takePhoto = async function (x) { const b = await alt.call(this, x); await warte(700); return b; };
    try { $('#ausloeser').click(); await warte(50); await tippe('#fertig'); await bis(() => $('#fundListe .fund'), 'Liste'); ok((await alle('fotos')).length === v + 1, 'Foto fehlt'); } finally { ImageCapture.prototype.takePhoto = alt; }
    $('#fundListe .fund').click(); await bis(() => $$('#fundFotos .weg').length === v + 1, 'Fotos'); const seiten = $$('#fundFotos figure button:not(.weg):not(.personenAuf)').map(k => k.textContent).join(); ok(seiten === 'Vorderseite,Rückseite,Vorderseite,Vorderseite', 'Seiten: ' + seiten); $$('#fundFotos .weg')[v].click(); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(() => $$('#fundFotos .weg').length === v, 'gelöscht');
    await tippe('#ergaenzen'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Ergänzen');
  });
  await test('Speicher voll: deutliche Meldung', async () => {
    const alt = FK.S.put; FK.S.put = async () => { throw new DOMException('voll', 'QuotaExceededError'); };
    try { await tippe('#ausloeser'); await bis(() => sicht('#meldung') && /nicht gespeichert/i.test($('#meldung').textContent), 'Meldung'); } finally { FK.S.put = alt; }
  });
  await test('Fertig: Fund steht in der Liste, Kamera und Mikrofon sind aus', async () => {
    const s = FK.strom(); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 1, 'Liste');
    ok(s.getTracks().every(t => t.readyState === 'ended'), 'Gerät noch an'); ok(/3 Fotos/.test($('#fundListe').textContent), $('#fundListe').textContent); passt('Besuch');
  });
  await test('Fund benennen, „Noch klären“, Ton abspielbar', async () => {
    $('#fundListe .fund').click(); await bis(() => sicht('#fundName'), 'Fund'); await bis(() => $$('#fundFotos img').length === 3 && $$('#fundTon audio').length >= 3, 'Fotos und Ton');
    $('#fundName').value = 'Brief: 1944 / Feldpost'; $('#fundName').dispatchEvent(new Event('change')); $('#klaeren').click(); passt('Fund');
    await bis(async () => { const f = (await alle('funde'))[0]; return f.klaeren && f.name.startsWith('Brief'); }, 'gespeichert');
    const a = $('#fundTon audio'); await bis(() => a.readyState >= 1 || a.error, 'Ton lädt'); ok(!a.error, 'Ton nicht abspielbar'); await tippe('#fundZurueck');
  });
  await test('Nur erzählen: ohne Kamera', async () => {
    await eintrag('#nurErzaehlen'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Aufnahme'); ok(!FK.strom().getVideoTracks().length && !sicht('#ausloeser'), 'Kamera an'); passt('Erzählen');
    await warte(2600); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 2, 'zweiter Fund');
  });
  await test('Nur Fotos: Mikrofon bleibt aus, auch nach „Beste Qualität“ und Unterbrechung', async () => {
    const v = (await alle('ton')).length, stumm = () => FK.strom() && FK.strom().getVideoTracks().length === 1 && !FK.strom().getAudioTracks().length;
    await eintrag('#nurFotos'); await bis(() => $('#lage').dataset.lage === 'ohne' && stumm() && $('#bild').videoWidth > 0, 'Kamera ohne Ton'); ok($('#lage').textContent === 'Ohne Ton', $('#lage').textContent); ok(!sicht('#pegel'), 'Pegel sichtbar'); await warte(300); passt('Nur Fotos');
    await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 4, 'Foto 1');
    await FK.besteQualitaetStart(); const dt = new DataTransfer(); dt.items.add(new File([await (await fetch('icons/icon-180.png')).blob()], 'IMG_2.png', { type: 'image/png' })); $('#besteDatei').files = dt.files; $('#besteDatei').dispatchEvent(new Event('change'));
    await bis(async () => (await alle('fotos')).length === 5, 'Foto 2'); await bis(stumm, 'Kamera wieder an, ohne Ton');
    const alt = FK.strom(); alt.getVideoTracks()[0].stop(); await FK.nachsehen(); ok(FK.strom() !== alt && stumm() && FK.strom().getVideoTracks()[0].readyState === 'live', 'Kamera nach Unterbrechung'); ok(!/Ton/.test($('#meldung').textContent), $('#meldung').textContent);
    await warte(2300); ok(!sicht('#leise'), 'Warnung zu leisem Ton'); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 3, 'dritter Fund');
    ok((await alle('ton')).length === v, 'Ton gespeichert'); ok(/2 Fotos, ohne Ton/.test($('#fundListe .fund').textContent), $('#fundListe .fund').textContent); passt('Besuch mit Nur Fotos');
    const p = await FK.packe((await alle('besuche'))[0]); ok(/"ton": \[\]/.test(await p[0].text()), 'Paket');
  });
  await test('Fund ohne Ton ergänzen, mit und ohne Mikrofon', async () => {
    const fund = async () => (await alle('funde')).sort((a, b) => b.nr - a.nr)[0], toene = async () => { const id = (await fund()).id; return (await alle('ton')).filter(t => t.fund === id).length; };
    await tippe('#fundListe .fund'); await tippe('#ergaenzenFotos'); await bis(() => $('#lage').dataset.lage === 'ohne', 'ohne Ton'); await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 6, 'Foto'); await tippe('#fertig'); ok(await toene() === 0, 'Ton trotz „Nur Fotos“');
    await tippe('#fundListe .fund'); passt('Fund ohne Ton'); await tippe('#ergaenzen'); await bis(() => $('#lage').dataset.lage === 'laeuft' && sicht('#pegel'), 'mit Ton'); await warte(2300); await tippe('#fertig'); await bis(async () => await toene() > 0, 'Ton ergänzt');
    await tippe('#fundListe .fund'); await tippe('#fundLoeschen'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(() => $$('#fundListe .fund').length === 2, 'gelöscht'); ok((await alle('fotos')).length === 3, 'Fotos übrig');
  });
  await test('Große Besuche werden aufgeteilt, kein Fund zerrissen oder vergessen', async () => {
    const p = FK.pakete([{ i: 1, g: 90 }, { i: 2, g: 90 }, { i: 3, g: 500 }, { i: 4, g: 10 }], 200, x => x.g);
    ok(JSON.stringify(p.map(x => x.map(y => y.i))) === '[[1,2],[3],[4]]', JSON.stringify(p)); ok(FK.pakete([], 200, x => x.g).length === 0, 'leer');
  });
  await test('Paket packen (Inhalt prüft Python)', async () => {
    await tippe('#senden'); const p = await bis(() => FK.fertigePakete && FK.fertigePakete.length && FK.fertigePakete, 'Paket'); passt('Senden'); ok(p.length === 1, 'Anzahl');
    ok(sicht('#paketListe button'), 'kein Sendeknopf'); await fetch('/zip?' + n, { method: 'POST', body: p[0] }); await tippe('#sendenZurueck');
  });
  await test('Kleine Pakete: „angekommen“ nur nach eigener Bestätigung, nur Offenes wird gepackt', async () => {
    const g = FK.GRENZE, da = async () => (await alle('funde')).sort((a, b) => a.nr - b.nr).map(f => !!f.angekommen && f.angekommen >= (f.geaendert || 0)).join(), knoepfe = () => $$('#paketListe .paket'), haken = () => $$('#paketListe .angekommen'); let abbruch = false, geteilt = [];
    ok(g <= 50e6, 'Pakete zu groß: ' + g);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true }); Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { if (abbruch) throw new DOMException('weg', 'AbortError'); geteilt.push(d.files); } });
    try {
      FK.GRENZE = 1; await tippe('#senden'); await bis(() => knoepfe().length === 2 && haken().length === 2, 'zwei Pakete'); passt('Zwei Pakete'); ok(sicht('#wege') && /iCloud Drive/.test($('#wege').textContent) && /Internet/.test($('#wege').textContent), 'Hinweis zu iCloud fehlt');
      abbruch = true; knoepfe()[0].click(); await warte(200); abbruch = false;
      knoepfe()[0].click(); await bis(() => geteilt.length === 1, 'geteilt'); await warte(300); ok(await da() === 'false,false', 'Senden allein gilt schon als angekommen'); ok(!/gesendet/i.test($('#paketListe').textContent + $('#packStand').textContent), 'behauptet „gesendet“'); ok(/Fund-01/.test(geteilt[0][0].name), geteilt[0][0].name);
      await tippe('#inICloud'); await bis(() => geteilt.length === 2, 'iCloud'); await warte(200); ok(geteilt[1].length === 1 && /Fund-01-bis-02/.test(geteilt[1][0].name) && geteilt[1][0].size > geteilt[0][0].size, 'iCloud: nicht eine Datei mit allem'); ok(await da() === 'false,false', 'iCloud gilt schon als angekommen');
      await tippe('#allesDa'); await bis(async () => await da() === 'true,true' && haken().every(h => h.getAttribute('aria-pressed') === 'true'), 'alles bestätigt'); await tippe('#allesDa'); await bis(async () => await da() === 'false,false' && haken().every(h => h.getAttribute('aria-pressed') === 'false'), 'alles zurück');
      haken()[0].click(); await bis(async () => await da() === 'true,false' && haken()[0].getAttribute('aria-pressed') === 'true', 'bestätigt'); haken()[0].click(); await bis(async () => await da() === 'false,false', 'zurückgenommen'); haken()[0].click(); await bis(async () => await da() === 'true,false', 'wieder bestätigt');
      await tippe('#sendenZurueck'); await bis(() => $$('#fundListe .fund').length === 2, 'Liste'); ok(/auf dem Mac/.test($$('#fundListe .fund')[1].textContent) && !/auf dem Mac/.test($$('#fundListe .fund')[0].textContent), 'Vermerk in der Liste');
      await tippe('#besuchZurueck'); await bis(() => /zum Teil/.test($('.stempel')?.textContent), 'Stempel'); ok(sicht('#erinnerung'), 'Erinnerung fehlt'); await tippe('.besuchKarte');
      await tippe('#senden'); await bis(() => knoepfe().length === 1, 'nur der offene'); haken()[0].click(); await bis(async () => await da() === 'true,true', 'zweiter');
      await tippe('#sendenZurueck'); await tippe('#besuchZurueck'); await bis(() => $('.stempel')?.textContent === 'auf dem Mac', 'Stempel fertig'); ok(!sicht('#erinnerung'), 'Erinnerung zu viel'); await tippe('.besuchKarte');
      await tippe('#senden'); await bis(() => sicht('#allesNochmal'), 'Alles noch einmal'); ok(!knoepfe().length && /auf dem Mac/.test($('#packStand').textContent), $('#packStand').textContent); passt('Alles da'); await tippe('#allesNochmal'); await bis(() => knoepfe().length === 2, 'wieder zwei'); await tippe('#sendenZurueck');
      await bis(() => $$('#fundListe .fund').length === 2, 'Liste'); $$('#fundListe .fund')[1].click(); for (let i = 0; i < 2; i++) { await tippe('#klaeren'); await warte(150); } ok(await da() === 'false,true', 'Änderung nicht bemerkt: ' + await da()); await tippe('#fundZurueck');
    } finally { FK.GRENZE = g; delete navigator.canShare; delete navigator.share; }
  });
  await test('Alte Vermerke „gesendet“ aus 0.4 zählen nicht als angekommen', async () => {
    await FK.S.put('besuche', { id: 'alt', name: 'alt', zeit: 1, gesendet: 9e15, jeFund: true }); await FK.S.put('funde', { id: 'altf', besuch: 'alt', nr: 1, zeit: 1, name: '', gesendet: 9e15 });
    try { await tippe('#besuchZurueck'); await bis(() => $$('.besuchKarte').length === 2, 'zwei Besuche'); const k = $$('.besuchKarte').find(x => /alt/.test(x.textContent)); ok(/nur hier/.test(k.textContent), k.textContent); } finally { await FK.S.besuchWeg('alt'); }
    $$('.besuchKarte').find(x => !/^alt/.test(x.textContent)).click(); await bis(() => sicht('#senden'), 'Besuch');
  });
  await test('Start erinnert an nicht gesendete Besuche, Mikrofon umschaltbar', async () => {
    await tippe('#besuchZurueck'); await bis(() => sicht('#erinnerung'), 'Erinnerung'); passt('Start mit Besuch');
    ok(!sicht('#mikrofon'), 'Mikrofon liegt offen auf der Startseite'); await tippe('#einstellungenAuf'); passt('Einstellungen'); await tippe('#mikrofon'); ok(FK.verstaerkt() === false, 'nicht umgeschaltet'); await tippe('#einstellungenZu'); await tippe('.besuchKarte'); await eintrag('#nurErzaehlen'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Aufnahme');
    ok(FK.strom().getAudioTracks()[0].getSettings().echoCancellation === false, 'Einstellung kommt nicht an'); await warte(300); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 3, 'dritter Fund');
    await tippe('#besuchZurueck'); await tippe('#einstellungenAuf'); await tippe('#mikrofon'); ok(FK.verstaerkt() === true, 'nicht zurück'); await tippe('#einstellungenZu'); await tippe('.besuchKarte'); await bis(() => sicht('#besuchLoeschen'), 'Besuch');
  });
  const wische = (k, dx, dy = 0) => { const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 20, z = (t, i) => k.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x + dx * i, clientY: y + dy * i })); z('pointerdown', 0); for (let i = 1; i <= 5; i++) z('pointermove', i / 5); z('pointerup', 1); if (Math.abs(dy) < 10) k.click(); };
  const wegKnopf = () => $$('.wischWeg').find(x => getComputedStyle(x).visibility === 'visible');
  await test('Wischen zeigt „Löschen“, erst das Antippen löscht den Fund', async () => {
    await bis(() => $$('#fundListe .fund').length === 3, 'drei Funde'); const v = (await alle('funde')).length, k = $('#fundListe .fund'); ok(!wegKnopf(), 'Löschen schon sichtbar');
    wische(k, 10, 90); await warte(300); ok(!wegKnopf(), 'Rollen öffnet Löschen'); wische(k, -25); await warte(300); wische(k, 120); await warte(300); ok(!wegKnopf() && sicht('#besuch'), 'kleiner oder falscher Wisch zählt');
    for (const dx of [-120, -200]) { wische(k, dx); await bis(wegKnopf, 'Löschen nach ' + dx); await warte(300); ok(sicht('#besuch') && (await alle('funde')).length === v, 'Wischen allein öffnet oder löscht'); const r = wegKnopf().getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); ok(o === wegKnopf() && r.width >= 48 && r.left >= 0 && r.right <= innerWidth, 'Löschen verdeckt'); k.click(); await bis(() => !wegKnopf(), 'zu'); ok(sicht('#besuch'), 'Antippen beim Schließen öffnet'); await warte(300); }
    wische(k, -120); await bis(wegKnopf, 'Löschen'); wische($$('#fundListe .fund')[1], -120); await warte(300); ok($$('.wischWeg').filter(x => getComputedStyle(x).visibility === 'visible').length === 1, 'zwei offen'); wische(k, -120); await warte(300);
    wegKnopf().click(); await bis(() => $$('#fundListe .fund').length === 2, 'weg'); const f = await alle('funde'); ok(f.length === v - 1, 'nicht gelöscht'); ok((await alle('ton')).every(t => f.some(x => x.id === t.fund)), 'Ton übrig');
    $('#fundListe .fund').click(); await bis(() => sicht('#fundName'), 'Fund öffnet sich noch'); await tippe('#fundZurueck');
  });
  await test('Besuch wegwischen: nicht bestätigt fragt nach, bestätigt nicht', async () => {
    await FK.S.put('besuche', { id: 'w', name: 'wisch', zeit: 1 }); await FK.S.put('funde', { id: 'wf', besuch: 'w', nr: 1, zeit: 1, name: '' }); await tippe('#besuchZurueck'); const karte = () => $$('.besuchKarte').find(x => /^wisch/.test(x.textContent)); await bis(karte, 'Karte');
    wische(karte(), -120); (await bis(wegKnopf, 'Löschen')).click(); await bis(() => $('#frage').open, 'Frage'); ok(/noch nicht auf dem Mac/.test($('#frage').textContent), 'Warnung'); $('#frageNein').click(); await warte(200); ok((await alle('besuche')).length === 2, 'trotz Nein gelöscht');
    await FK.S.put('funde', { id: 'wf', besuch: 'w', nr: 1, zeit: 1, name: '', angekommen: 5 }); wische(karte(), -120); (await bis(wegKnopf, 'Löschen')).click(); await bis(async () => (await alle('besuche')).length === 1, 'weg'); ok(!$('#frage').open && !(await alle('funde')).some(x => x.besuch === 'w'), 'Rest'); await tippe('.besuchKarte'); await bis(() => sicht('#besuchLoeschen'), 'Besuch');
  });
  await test('Löschen fragt nach und warnt bei nicht gesendetem Besuch', async () => {
    await tippe('#besuchLoeschen'); await bis(() => $('#frage').open, 'Frage'); ok(/noch nicht auf dem Mac/i.test($('#frage').textContent), $('#frage').textContent); passt('Frage'); $('#frageNein').click(); await warte(200);
    ok((await alle('besuche')).length === 1 && (await alle('fotos')).length === 3, 'trotz Nein gelöscht');
    await tippe('#besuchLoeschen'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(async () => !(await alle('besuche')).length, 'weg');
    for (const s of ['funde', 'fotos', 'ton']) ok(!(await alle(s)).length, 'Reste in ' + s);
  });
  await test('Wer ist dabei, Fragen, Merken, Personen auf Fotos', async () => {
    const familie = async () => (await alle('besuche'))[0], eins = async () => (await alle('funde'))[0], foto = async () => (await alle('fotos'))[0];
    await tippe('#neuerBesuch'); $('#besuchName').value = 'Familie Test'; $('#besuchDabei').value = 'Anna, Bernd'; passt('Neue Familie'); await tippe('#besuchAnlegen');
    await bis(() => sicht('#frageNeu'), 'Fragen'); ok((await familie()).dabei === 'Anna, Bernd' && $('#dabei').value === 'Anna, Bernd', 'dabei fehlt');
    $('#frageNeu').value = '<img src=x onerror=window.BOESE2=1> Wann?'; await tippe('#frageDazu'); await bis(() => $$('#fragenListe .haken').length === 1, 'Frage'); ok(!window.BOESE2 && !$('#fragenListe img'), 'Frage wurde ausgeführt'); ok($('#frageNeu').value === '', 'Feld nicht leer'); passt('Familie mit Frage');
    await eintrag('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft' && $('#bild').videoWidth > 0, 'Aufnahme'); await warte(2300); passt('Aufnahme mit Merken');
    ok($('#fertig').getBoundingClientRect().bottom <= innerHeight && $('#ausloeser').getBoundingClientRect().bottom <= innerHeight, 'Knöpfe nicht sichtbar'); ok($('#sucher').getBoundingClientRect().height > 150, 'Kamerabild zu klein: ' + $('#sucher').getBoundingClientRect().height);
    await tippe('#merken'); await warte(150); await tippe('#merken'); await bis(async () => ((await eins()).marken || []).length === 2, 'zwei Marken'); ok($('#merken').textContent === 'Gemerkt: 2', $('#merken').textContent);
    ok($('#fragenAuf').textContent === 'Fragen: 1 offen', $('#fragenAuf').textContent); await tippe('#fragenAuf'); await bis(() => $('#fragen').open, 'Fragen offen'); passt('Fragen beim Aufnehmen'); $('#fragen .haken').click(); await bis(async () => (await familie()).fragen[0].erledigt, 'abgehakt'); await tippe('#fragenZu'); ok($('#lage').dataset.lage === 'laeuft', 'Ton gestört');
    await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 1 && sicht('#letztes'), 'Foto'); const vorher = (await foto()).blob.size;
    await tippe('#letztes'); await tippe('#lupePersonen'); await bis(() => $('#personen').open && $('#personenBild').naturalWidth > 0 && $('#personenBild').getBoundingClientRect().width > 50, 'Personen'); await warte(150);
    const r = $('#personenBild').getBoundingClientRect(); $('#personenBild').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.left + r.width / 4, clientY: r.top + r.height / 2 }));
    await bis(async () => ((await foto()).personen || []).length === 1, 'Person'); const p = (await foto()).personen[0]; ok(Math.abs(p.x - .25) < .02 && Math.abs(p.y - .5) < .02, 'Stelle: ' + p.x + ' ' + p.y);
    const name = $('#personenListe input'); name.value = 'Onkel Test'; name.dispatchEvent(new Event('input')); await bis(async () => (await foto()).personen[0].name === 'Onkel Test', 'Name'); passt('Personen'); ok((await foto()).blob.size === vorher, 'Foto verändert');
    await tippe('#personenZu'); await tippe('#fertig'); await bis(() => $('#fundListe .fund'), 'Liste');
    const text = await (await FK.packe(await familie()))[0].text(), teile = ['"dabei": "Anna, Bernd"', '"fragen"', '"erledigt": true', '"merken"', '"personen"', 'Onkel Test'];
    for (const t of teile) ok(text.includes(t), 'fehlt im Paket: ' + t); ok(/"merken": \[\s*\{\s*"zeit": "[^"]*",\s*"ton": "ton-01[^"]*",\s*"sekunde": \d/.test(text), 'Marke ohne Ton und Sekunde');
    const f = await eins(); f.angekommen = Date.now(); await FK.S.put('funde', f); await tippe('#besuchZurueck'); await bis(() => $('.stempel')?.textContent === 'auf dem Mac', 'Stempel'); await tippe('.besuchKarte');
    await bis(() => sicht('#dabei'), 'Familie'); await warte(20); $('#dabei').value = 'Anna'; $('#dabei').dispatchEvent(new Event('change')); await warte(200); await tippe('#besuchZurueck'); await bis(() => $('.stempel') && $('.stempel').textContent !== 'auf dem Mac', 'Änderung nicht bemerkt'); await tippe('.besuchKarte');
    await tippe('#senden'); await bis(() => $$('#paketListe .paket').length === 1, 'noch einmal senden'); await tippe('#sendenZurueck');
    await tippe('#fragenListe .weg'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageNein').click(); await warte(150); ok((await familie()).fragen.length === 1, 'trotz Nein gelöscht');
    await tippe('#fundListe .fund'); await tippe('#fundFotos .personenAuf'); await bis(() => $('#personenListe .weg'), 'Person'); await tippe('#personenListe .weg'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageJa').click(); await bis(async () => !(await foto()).personen.length, 'Person weg'); await tippe('#personenZu'); await tippe('#fundZurueck');
    await eintrag('#nurFotos'); await bis(() => $('#lage').dataset.lage === 'ohne', 'ohne Ton'); ok(!sicht('#merken'), 'Merken ohne Ton'); await tippe('#fertig');
  });
  await fetch('/ergebnis?' + n, { method: 'POST', body: JSON.stringify(erg) });
})();
