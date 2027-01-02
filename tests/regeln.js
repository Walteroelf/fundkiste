'use strict';
/* Bedient die App wie ein Mensch: antippen, warten, nachsehen. Kamera und Mikrofon sind Attrappen von Chrome. */
(async () => {
  const erg = [], $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const bis = async (f, was, ms = 9000) => { const t = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw Error('wartet vergeblich: ' + was + (sicht('#meldung') ? ' [' + $('#meldung').textContent + ']' : '')); await warte(60); } };
  const [n, teil] = location.search.slice(1).split(',').map(Number); let dran = !teil;
  const test = async (n, f) => { if (!dran) return; try { await f(); erg.push([n, '']); } catch (e) { erg.push([n, String(e.message || e)]); } };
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
  const senden = async () => { await tippe('#zahnrad'); await tippe('#senden'); };
  /* Markieren: erst das Plus, dann die Stelle */
  const marke = async (x, y) => { await tippe('#markieren'); aufBild(x, y); await bis(() => sicht('#karte'), 'Karte'); };
  const mehr = async s => { if (!sicht(s)) await tippe('#mehr'); await tippe(s); };
  const eintrag = async s => { await tippe('#neuerEintrag'); await tippe(s); };

  /* Viele Chrome-Fenster zugleich: Die Kamera-Attrappe erst wach werden lassen, sonst misst man nur den Start von Chrome. */
  try { const w = await navigator.mediaDevices.getUserMedia({ audio: true, video: true }); w.getTracks().forEach(t => t.stop()); } catch { /* zeigt sich in den Tests */ }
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
    ok($('#neuerBesuch').textContent === 'Neue Familie', $('#neuerBesuch').textContent); ok($('#neuerEintrag').textContent.trim() === '+ Neuer Eintrag', 'Knopf');
    await tippe('#neuerEintrag'); await bis(() => $('#wahl').open, 'Auswahl'); passt('Auswahl');
    const t = $$('#wahl button').map(k => k.textContent.trim()).join(); ok(t === 'Foto,Foto mit Tonaufnahme,Nur erzählen,Frage aufschreiben,Abbrechen', t);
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
    const r = FK.strom(); await tippe('#letztes'); await bis(() => $('#ansicht').open && $('#bildGross').naturalWidth > 0, 'große Ansicht'); passt('Ansicht'); ok(!sicht('#besteKnopf') && !sicht('#drehen'), 'Seltenes liegt offen'); await tippe('#mehr'); passt('Ansicht mehr'); ok(sicht('#besteKnopf') && /Schärfer neu aufnehmen/.test($('#besteKnopf').textContent), 'Schärfer fehlt'); await tippe('#ansichtZu'); ok(!$('#ansicht').open && FK.strom() === r && $('#lage').dataset.lage === 'laeuft', 'Ton gestört');
  });
  await test('Keine unnötigen Knöpfe beim Aufnehmen', async () => {
    ok(!$('.arten'), 'Art-Knöpfe noch da'); ok(!sicht('#objektiv') && !sicht('#besteKnopf'), 'Objektiv oder Beste Qualität auf der Aufnahme'); ok(!sicht('#fragenAuf'), 'Fragen ohne offene Fragen');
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
    $('#fundListe .fund').click(); await bis(() => $$('#fundFotos .foto').length === v + 1, 'Fotos'); ok(!$('#fundFotos figure button:not(.foto):not(.plus)'), 'Knöpfe unter den Fotos'); $$('#fundFotos .foto')[1].click(); await bis(() => $('#ansicht').open, 'Ansicht'); await tippe('#mehr'); ok($('#seiteKnopf').textContent === 'Rückseite' && !sicht('#besteKnopf'), 'Seite oder Schärfer: ' + $('#seiteKnopf').textContent); await tippe('#ansichtZu'); await bis(() => $$('#fundFotos .foto').length === v + 1, 'Fotos'); $$('#fundFotos .foto')[v].click(); await mehr('#ansichtWeg'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(() => !$('#ansicht').open && $$('#fundFotos .foto').length === v, 'gelöscht');
    await tippe('#ergaenzen'); await tippe('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Ergänzen');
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
    await tippe('#fundListe .fund'); await tippe('#ergaenzen'); await tippe('#nurFotos'); await bis(() => $('#lage').dataset.lage === 'ohne', 'ohne Ton'); await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 6, 'Foto'); await tippe('#fertig'); ok(await toene() === 0, 'Ton trotz „Nur Fotos“');
    await tippe('#fundListe .fund'); passt('Fund ohne Ton'); await tippe('#ergaenzen'); await tippe('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft' && sicht('#pegel'), 'mit Ton'); await warte(2300); await tippe('#fertig'); await bis(async () => await toene() > 0, 'Ton ergänzt');
    await tippe('#fundListe .fund'); await tippe('#fundLoeschen'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(() => $$('#fundListe .fund').length === 2, 'gelöscht'); ok((await alle('fotos')).length === 3, 'Fotos übrig');
  });
  await test('Große Besuche werden aufgeteilt, kein Fund zerrissen oder vergessen', async () => {
    const p = FK.pakete([{ i: 1, g: 90 }, { i: 2, g: 90 }, { i: 3, g: 500 }, { i: 4, g: 10 }], 200, x => x.g);
    ok(JSON.stringify(p.map(x => x.map(y => y.i))) === '[[1,2],[3],[4]]', JSON.stringify(p)); ok(FK.pakete([], 200, x => x.g).length === 0, 'leer');
  });
  await test('Paket packen (Inhalt prüft Python)', async () => {
    await senden(); const p = await bis(() => FK.fertigePakete && FK.fertigePakete.length && FK.fertigePakete, 'Paket'); passt('Senden'); ok(p.length === 1, 'Anzahl');
    ok(sicht('#paketListe button'), 'kein Sendeknopf'); await fetch('/zip?' + n, { method: 'POST', body: p[0] }); await tippe('#sendenZurueck');
  });
  await test('Kleine Pakete: „angekommen“ nur nach eigener Bestätigung, nur Offenes wird gepackt', async () => {
    const g = FK.GRENZE, da = async () => (await alle('funde')).sort((a, b) => a.nr - b.nr).map(f => !!f.angekommen && f.angekommen >= (f.geaendert || 0)).join(), knoepfe = () => $$('#paketListe .paket'), haken = () => $$('#paketListe .angekommen'); let abbruch = false, geteilt = [];
    ok(g <= 50e6, 'Pakete zu groß: ' + g);
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true }); Object.defineProperty(navigator, 'share', { configurable: true, value: async d => { if (abbruch) throw new DOMException('weg', 'AbortError'); geteilt.push(d.files); } });
    try {
      FK.GRENZE = 1; await senden(); await bis(() => knoepfe().length === 2 && haken().length === 2, 'zwei Pakete'); passt('Zwei Pakete'); ok(sicht('#wege') && /iCloud Drive/.test($('#wege').textContent) && /Internet/.test($('#wege').textContent), 'Hinweis zu iCloud fehlt');
      abbruch = true; knoepfe()[0].click(); await warte(200); abbruch = false;
      knoepfe()[0].click(); await bis(() => geteilt.length === 1, 'geteilt'); await warte(300); ok(await da() === 'false,false', 'Senden allein gilt schon als angekommen'); ok(!/gesendet/i.test($('#paketListe').textContent + $('#packStand').textContent), 'behauptet „gesendet“'); ok(/Fund-01/.test(geteilt[0][0].name), geteilt[0][0].name);
      await tippe('#inICloud'); await bis(() => geteilt.length === 2, 'iCloud'); await warte(200); ok(geteilt[1].length === 1 && /Fund-01-bis-02/.test(geteilt[1][0].name) && geteilt[1][0].size > geteilt[0][0].size, 'iCloud: nicht eine Datei mit allem'); ok(await da() === 'false,false', 'iCloud gilt schon als angekommen');
      await tippe('#allesDa'); await bis(async () => await da() === 'true,true' && haken().every(h => h.getAttribute('aria-pressed') === 'true'), 'alles bestätigt'); await tippe('#allesDa'); await bis(async () => await da() === 'false,false' && haken().every(h => h.getAttribute('aria-pressed') === 'false'), 'alles zurück');
      haken()[0].click(); await bis(async () => await da() === 'true,false' && haken()[0].getAttribute('aria-pressed') === 'true', 'bestätigt'); haken()[0].click(); await bis(async () => await da() === 'false,false', 'zurückgenommen'); haken()[0].click(); await bis(async () => await da() === 'true,false', 'wieder bestätigt');
      await tippe('#sendenZurueck'); await bis(() => $$('#fundListe .fund').length === 2, 'Liste'); ok(/auf dem Mac/.test($$('#fundListe .fund')[1].textContent) && !/auf dem Mac/.test($$('#fundListe .fund')[0].textContent), 'Vermerk in der Liste');
      await tippe('#besuchZurueck'); await bis(() => /zum Teil/.test($('.stempel')?.textContent), 'Stempel'); ok(sicht('#erinnerung'), 'Erinnerung fehlt'); await tippe('.besuchKarte');
      await senden(); await bis(() => knoepfe().length === 1, 'nur der offene'); haken()[0].click(); await bis(async () => await da() === 'true,true', 'zweiter');
      await tippe('#sendenZurueck'); await tippe('#besuchZurueck'); await bis(() => $('.stempel')?.textContent === 'auf dem Mac', 'Stempel fertig'); ok(!sicht('#erinnerung'), 'Erinnerung zu viel'); await tippe('.besuchKarte');
      await senden(); await bis(() => sicht('#allesNochmal'), 'Alles noch einmal'); ok(!knoepfe().length && /auf dem Mac/.test($('#packStand').textContent), $('#packStand').textContent); passt('Alles da'); await tippe('#allesNochmal'); await bis(() => knoepfe().length === 2, 'wieder zwei'); await tippe('#sendenZurueck');
      await bis(() => $$('#fundListe .fund').length === 2, 'Liste'); $$('#fundListe .fund')[1].click(); for (let i = 0; i < 2; i++) { await tippe('#klaeren'); await warte(150); } ok(await da() === 'false,true', 'Änderung nicht bemerkt: ' + await da()); await tippe('#fundZurueck');
    } finally { FK.GRENZE = g; delete navigator.canShare; delete navigator.share; }
  });
  await test('Alte Vermerke „gesendet“ aus 0.4 zählen nicht als angekommen', async () => {
    await FK.S.put('besuche', { id: 'alt', name: 'alt', zeit: 1, gesendet: 9e15, jeFund: true }); await FK.S.put('funde', { id: 'altf', besuch: 'alt', nr: 1, zeit: 1, name: '', gesendet: 9e15 });
    try { await tippe('#besuchZurueck'); await bis(() => $$('.besuchKarte').length === 2, 'zwei Besuche'); const k = $$('.besuchKarte').find(x => /alt/.test(x.textContent)); ok(/nur hier/.test(k.textContent), k.textContent); } finally { await FK.S.besuchWeg('alt'); }
    $$('.besuchKarte').find(x => !/^alt/.test(x.textContent)).click(); await bis(() => sicht('#zahnrad'), 'Besuch');
  });
  await test('Start erinnert an nicht gesendete Besuche, Mikrofon umschaltbar', async () => {
    await tippe('#besuchZurueck'); await bis(() => sicht('#erinnerung'), 'Erinnerung'); passt('Start mit Besuch');
    ok(!sicht('#mikrofon'), 'Mikrofon liegt offen auf der Startseite'); await tippe('#einstellungenAuf'); passt('Einstellungen'); await tippe('#mikrofon'); ok(FK.verstaerkt() === false, 'nicht umgeschaltet'); await tippe('#einstellungenZu'); await tippe('.besuchKarte'); await eintrag('#nurErzaehlen'); await bis(() => $('#lage').dataset.lage === 'laeuft', 'Aufnahme');
    ok(FK.strom().getAudioTracks()[0].getSettings().echoCancellation === false, 'Einstellung kommt nicht an'); await warte(300); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 3, 'dritter Fund');
    await tippe('#besuchZurueck'); await tippe('#einstellungenAuf'); await tippe('#mikrofon'); ok(FK.verstaerkt() === true, 'nicht zurück'); await tippe('#einstellungenZu'); await tippe('.besuchKarte'); await bis(() => sicht('#neuerEintrag'), 'Besuch');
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
    await FK.S.put('funde', { id: 'wf', besuch: 'w', nr: 1, zeit: 1, name: '', angekommen: 5 }); wische(karte(), -120); (await bis(wegKnopf, 'Löschen')).click(); await bis(async () => (await alle('besuche')).length === 1, 'weg'); ok(!$('#frage').open && !(await alle('funde')).some(x => x.besuch === 'w'), 'Rest'); await tippe('.besuchKarte'); await bis(() => sicht('#neuerEintrag'), 'Besuch');
  });
  await test('Familie löschen geht nur durch Wischen und warnt', async () => {
    ok(!$('#besuchLoeschen'), 'Knopf „Familie löschen“ noch da'); await tippe('#besuchZurueck'); const k = await bis(() => $('.besuchKarte'), 'Karte'); wische(k, -120); (await bis(wegKnopf, 'Löschen')).click(); await bis(() => $('#frage').open, 'Frage'); ok(/noch nicht auf dem Mac/i.test($('#frage').textContent), $('#frage').textContent); for (const s of ['#frageNein', '#frageJa']) { const r = $(s).getBoundingClientRect(); ok(r.height >= 47.5 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, 'Frage: ' + s + ' passt nicht'); } $('#frageNein').click(); await warte(400);
    ok((await alle('besuche')).length === 1 && (await alle('fotos')).length === 3, 'trotz Nein gelöscht');
    wische($('.besuchKarte'), -120); (await bis(wegKnopf, 'Löschen')).click(); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(async () => !(await alle('besuche')).length, 'weg');
    for (const s of ['funde', 'fotos', 'ton']) ok(!(await alle(s)).length, 'Reste in ' + s);
  });
  const familie = async () => (await alle('besuche'))[0], eins = async () => (await alle('funde'))[0], foto = async () => (await alle('fotos'))[0];
  const zeiger = (art, id, x, y) => $('#buehne').dispatchEvent(new PointerEvent(art, { bubbles: true, cancelable: true, pointerId: id, isPrimary: id === 1, pointerType: 'touch', clientX: x, clientY: y }));
  /* Antippen an einer Stelle des gezeigten Bildes, Angabe als Anteil */
  const aufBild = (ax, ay) => { const r = $('#flaeche').getBoundingClientRect(), x = r.left + r.width * ax, y = r.top + r.height * ay; zeiger('pointerdown', 1, x, y); zeiger('pointerup', 1, x, y); };
  const schreibe = (s, v) => { $(s).value = v; $(s).dispatchEvent(new Event('input')); };
  const nahe = (a, b) => Math.abs(a - b) < .02;
  await test('Wer ist dabei, Fragen und Merken', async () => {
    await tippe('#neuerBesuch'); $('#besuchName').value = 'Familie Test'; $('#besuchDabei').value = 'Anna, Bernd'; passt('Neue Familie'); await tippe('#besuchAnlegen');
    await bis(() => sicht('#neuerEintrag'), 'Familie'); ok(!sicht('#dabei') && !sicht('#senden') && !$('#besuch input'), 'Seltenes liegt offen'); ok($('#neuerEintrag').getBoundingClientRect().top < 160, 'Plus nicht oben'); await tippe('#zahnrad'); await bis(() => sicht('#dabei'), 'Zahnrad'); passt('Zahnrad'); ok((await familie()).dabei === 'Anna, Bernd' && $('#dabei').value === 'Anna, Bernd', 'dabei fehlt'); await tippe('#familieZurueck');
    await eintrag('#neueFrage'); await bis(() => $('#frageBlatt').open, 'Frage schreiben'); passt('Frage schreiben'); await tippe('#frageZu'); ok(!((await familie()).fragen || []).length, 'Abbrechen legt an'); await eintrag('#neueFrage'); await tippe('#frageDazu'); ok($('#frageBlatt').open && !((await familie()).fragen || []).length, 'leere Frage');
    $('#frageNeu').value = '<img src=x onerror=window.BOESE2=1> Wann?'; await tippe('#frageDazu'); await bis(() => $$('#fragenListe .haken').length === 1 && !$('#frageBlatt').open, 'Frage'); ok(!window.BOESE2 && !$('#fragenListe img'), 'Frage wurde ausgeführt'); ok($('#fragenListe').getBoundingClientRect().top > $('#neuerEintrag').getBoundingClientRect().bottom, 'Reihenfolge'); passt('Familie mit Frage');
    await eintrag('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft' && $('#bild').videoWidth > 0, 'Aufnahme'); await warte(2300); passt('Aufnahme mit Merken');
    ok($('#fertig').getBoundingClientRect().bottom <= innerHeight && $('#ausloeser').getBoundingClientRect().bottom <= innerHeight, 'Knöpfe nicht sichtbar'); ok($('#sucher').getBoundingClientRect().height > 150, 'Kamerabild zu klein');
    await tippe('#merken'); await warte(150); await tippe('#merken'); await bis(async () => ((await eins()).marken || []).length === 2, 'zwei Marken'); ok($('#merken').textContent === 'Gemerkt: 2', $('#merken').textContent);
    ok($('#fragenAuf').textContent === 'Fragen: 1 offen', $('#fragenAuf').textContent); await tippe('#fragenAuf'); await bis(() => $('#fragen').open, 'Fragen offen'); passt('Fragen beim Aufnehmen'); $('#fragen .haken').click(); await bis(async () => (await familie()).fragen[0].erledigt, 'abgehakt'); await tippe('#fragenZu'); ok($('#lage').dataset.lage === 'laeuft' && !sicht('#fragenAuf'), 'Ton gestört oder Knopf noch da');
    await tippe('#ausloeser'); await bis(async () => (await alle('fotos')).length === 1 && sicht('#letztes'), 'Foto');
  });
  await test('Personen: antippen, Karte mit Vermutung, Geburtsjahr und anderer Meinung', async () => {
    const vorher = (await foto()).blob.size; await tippe('#letztes'); await bis(() => $('#ansicht').open && $('#flaeche').getBoundingClientRect().width > 50, 'Ansicht'); ok(!sicht('#karte'), 'Karte ohne Person'); aufBild(.6, .6); await warte(200); ok(!((await foto()).personen || []).length && !sicht('#karte'), 'bloßer Tipp legt an'); await tippe('#markieren'); ok(sicht('#setzen') && !sicht('#markieren'), 'Hinweis fehlt'); passt('Stelle tippen'); await tippe('#setzenZu'); aufBild(.6, .6); await warte(150); ok(!((await foto()).personen || []).length, 'nach Abbrechen'); await tippe('#markieren');
    aufBild(.25, .5); await bis(async () => ((await foto()).personen || []).length === 1 && sicht('#karte'), 'Person'); let p = (await foto()).personen[0]; ok(nahe(p.x, .25) && nahe(p.y, .5), 'Stelle: ' + p.x + ' ' + p.y); ok(p.zeiten.length === 1, 'Stelle im Ton fehlt');
    const ring = () => $('.marker'); ok(ring().dataset.wie === 'unbekannt' && /\?/.test(ring().textContent), 'ohne Name nicht „unbekannt“');
    schreibe('#kName', 'Onkel Test'); await bis(() => ring().dataset.wie === 'vermutet', 'ohne Wahl nicht „vermutet“'); await tippe('#kSicher'); await bis(() => ring().dataset.wie === 'sicher', 'sicher');
    schreibe('#kGeboren', 'um 1920'); schreibe('#kNotiz', 'Bruder von Oma?'); $$('#kWer button').find(k => k.textContent === 'Anna').click(); passt('Karte');
    await tippe('#kMeinung'); await bis(() => sicht('#kName2'), 'zweite Meinung'); schreibe('#kName2', 'Otto'); $$('#kWer2 button').find(k => k.textContent === 'Bernd').click(); await bis(() => ring().dataset.wie === 'vermutet', 'Widerspruch nicht gestrichelt');
    await bis(async () => { const m = (await foto()).personen[0].meinungen; return m.length === 2 && m[0].sicher && m[0].geboren === 'um 1920' && m[0].wer === 'Anna' && m[0].notiz && m[1].name === 'Otto' && m[1].wer === 'Bernd'; }, 'gespeichert'); ok((await foto()).blob.size === vorher, 'Foto verändert');
    await tippe('#kZu'); ok(!sicht('#karte'), 'Karte noch offen'); const zeile = () => $$('#markenListe button').map(k => k.textContent); ok(zeile().length === 1 && /1.*Onkel Test/.test(zeile()[0]), 'Liste: ' + zeile()); passt('Foto mit Liste'); $('#markenListe button').click(); await bis(() => sicht('#karte') && $('#kName').value === 'Onkel Test', 'Karte aus der Liste'); await tippe('#kZu'); ring().click(); await bis(() => sicht('#karte'), 'Karte vom Ring'); await tippe('#kZu');
  });
  await test('Zoom: Bild wird größer, Markierungen nicht', async () => {
    const b = $('#buehne').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, breit = () => $('#flaeche').getBoundingClientRect().width, v = breit(), m = $('.marker').getBoundingClientRect().width, n = (await foto()).personen.length;
    zeiger('pointerdown', 1, x - 20, y); zeiger('pointerdown', 2, x + 20, y); zeiger('pointermove', 1, x - 80, y); zeiger('pointermove', 2, x + 80, y); zeiger('pointerup', 1, x - 80, y); zeiger('pointerup', 2, x + 80, y); await warte(200);
    ok(breit() > v * 2, 'nicht vergrößert: ' + v + ' ' + breit()); ok(Math.abs($('.marker').getBoundingClientRect().width - m) < 1, 'Markierung wächst mit'); ok((await foto()).personen.length === n, 'Zoomen legt Person an');
    zeiger('pointerdown', 1, x, y); zeiger('pointermove', 1, x + 30, y); zeiger('pointerup', 1, x + 30, y); await warte(150); ok((await foto()).personen.length === n, 'Schieben legt Person an');
  });
  await test('Drehen: Anzeige dreht sich, Original und Personen bleiben richtig', async () => {
    const vorher = (await foto()).blob.size, w = $('#bildGross').naturalWidth, h = $('#bildGross').naturalHeight; await mehr('#drehen'); await bis(async () => (await foto()).drehung === 90 && $('#bildGross').naturalWidth < $('#bildGross').naturalHeight === w > h && $('#bildGross').complete, 'gedreht'); await warte(300);
    const r = $('#flaeche').getBoundingClientRect(), m = $('.marker').getBoundingClientRect(); ok(nahe((m.left + m.width / 2 - r.left) / r.width, .5) && nahe((m.top + m.height / 2 - r.top) / r.height, .25), 'Markierung wandert nicht mit');
    await marke(.8, .3); await bis(async () => (await foto()).personen.length === 2, 'zweite Person'); const q = (await foto()).personen[1]; ok(nahe(q.x, .3) && nahe(q.y, .2), 'Stelle nach Drehen: ' + q.x + ' ' + q.y); ok((await foto()).blob.size === vorher, 'Original verändert');
    await tippe('#kWeg'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageNein').click(); await warte(150); ok((await foto()).personen.length === 2, 'trotz Nein gelöscht'); await tippe('#kWeg'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageJa').click(); await bis(async () => (await foto()).personen.length === 1, 'weg'); await tippe('#ansichtZu'); await tippe('#fertig'); await bis(() => $('#fundListe .fund'), 'Liste');
  });
  await test('Querformat: alles passt, Bild links, Knöpfe rechts', async () => {
    const f = window.frameElement, w = f.width, h = f.height; f.width = h; f.height = w;
    try { await warte(300); ok(innerWidth > innerHeight, 'nicht quer'); passt('Familie quer');
      await eintrag('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft' && $('#bild').videoWidth > 0, 'Aufnahme'); await tippe('#ausloeser'); await bis(() => sicht('#letztes'), 'Foto'); await bis(() => !$('#ausloeser').disabled, 'frei'); await warte(200); passt('Aufnahme quer');
      for (const s of ['#ausloeser', '#fertig', '#merken', '#rueckseite', '#letztes']) { const r = $(s).getBoundingClientRect(); ok(r.top >= 0 && r.bottom <= innerHeight + .5, s + ' nicht sichtbar'); ok(r.left >= $('#sucher').getBoundingClientRect().right - 1, s + ' nicht rechts vom Bild'); }
      await tippe('#letztes'); await bis(() => $('#ansicht').open && $('#flaeche').getBoundingClientRect().height > 50, 'Ansicht'); passt('Ansicht quer'); await marke(.5, .5); await warte(200); passt('Karte quer'); ok($('#flaeche').getBoundingClientRect().bottom <= innerHeight, 'Bild ragt heraus'); await tippe('#kZu'); await tippe('#ansichtZu'); await tippe('#fertig'); await bis(() => $$('#fundListe .fund').length === 2, 'Liste');
    } finally { f.width = w; f.height = h; await warte(300); }
  });
  await test('Paket enthält Personen, Drehung und Merkstellen; Änderungen gelten als offen', async () => {
    const text = await (await FK.packe(await familie()))[0].text(), teile = ['"dabei": "Anna, Bernd"', '"erledigt": true', '"merken"', '"drehung": 90', '"meinungen"', 'Onkel Test', 'um 1920', '"sicher": true', '"wer": "Bernd"', '"stellen"'];
    for (const t of teile) ok(text.includes(t), 'fehlt im Paket: ' + t); ok(/"merken": \[\s*\{\s*"zeit": "[^"]*",\s*"ton": "ton-01[^"]*",\s*"sekunde": \d/.test(text), 'Marke ohne Ton und Sekunde'); ok(/"stellen": \[\s*\{\s*"ton": "ton-01[^"]*",\s*"sekunde": \d/.test(text), 'Person ohne Stelle im Ton');
    for (const f of await alle('funde')) { f.angekommen = Date.now(); await FK.S.put('funde', f); } await tippe('#besuchZurueck'); await bis(() => $('.stempel')?.textContent === 'auf dem Mac', 'Stempel'); await tippe('.besuchKarte');
    await tippe('#zahnrad'); await bis(() => sicht('#dabei'), 'Familie'); await warte(50); $('#dabei').value = 'Anna'; $('#dabei').dispatchEvent(new Event('change')); await warte(200); await tippe('#familieZurueck'); await tippe('#besuchZurueck'); await bis(() => $('.stempel') && $('.stempel').textContent !== 'auf dem Mac', 'Änderung nicht bemerkt'); await tippe('.besuchKarte');
    await senden(); await bis(() => $$('#paketListe .paket').length === 1, 'noch einmal senden'); await tippe('#sendenZurueck');
    (await bis(() => $('#fragenListe .haken'), 'Frage')).click(); await bis(async () => !(await familie()).fragen[0].erledigt, 'Haken weg'); wische($('#fragenListe .haken'), -120); await bis(wegKnopf, 'Löschen'); await warte(300); ok((await familie()).fragen.length === 1 && !(await familie()).fragen[0].erledigt, 'Wischen allein wirkt'); wegKnopf().click(); await bis(async () => !(await familie()).fragen.length && !$('#fragenListe .haken'), 'gelöscht');
    await eintrag('#nurFotos'); await bis(() => $('#lage').dataset.lage === 'ohne', 'ohne Ton'); ok(!sicht('#merken'), 'Merken ohne Ton'); await tippe('#fertig');
  });
  /* ---- Fassung 0.9: eigener Teil mit eigener Familie, läuft gleichzeitig mit dem ersten ---- */
  dran = teil === 1;
  await test('Vorbereiten: Familie mit bekannten Personen', async () => {
    const c = document.createElement('canvas'); c.width = 400; c.height = 300; c.getContext('2d').fillRect(0, 0, 200, 300); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg')), m = (name, geboren = '') => ({ x: .5, y: .5, meinungen: [{ name, geboren, sicher: true }] });
    await FK.S.put('besuche', { id: 'neun', name: 'Familie Test', dabei: 'Anna', zeit: 1, letzteNr: 1 }); await FK.S.put('funde', { id: 'n1', besuch: 'neun', nr: 1, zeit: 1, name: '' }); await FK.S.put('fotos', { id: 'nf', fund: 'n1', zeit: 1, breite: 400, hoehe: 300, weg: 'foto', blob, personen: [m('Onkel Test', 'um 1920'), m('Otto')] });
    await tippe('#einstellungenAuf'); await tippe('#einstellungenZu'); await tippe('.besuchKarte'); await bis(() => sicht('#neuerEintrag'), 'Familie');
  });
  await test('Vorschaubild kommt sofort, zu frühes Antippen öffnet das Foto von selbst', async () => {
    await eintrag('#neuerFund'); await bis(() => $('#lage').dataset.lage === 'laeuft' && $('#bild').videoWidth > 0, 'Aufnahme'); await warte(500);
    const alt = ImageCapture.prototype.takePhoto, v = (await alle('fotos')).length; ImageCapture.prototype.takePhoto = async function (x) { const b = await alt.call(this, x); await warte(2000); return b; };
    try { const t = Date.now(); $('#ausloeser').click(); await bis(() => sicht('#letztes') && $('#letztes img').naturalWidth > 0, 'Vorschau', 1200); ok((await alle('fotos')).length === v, 'Test zu langsam: ' + (Date.now() - t)); $('#letztes').click(); await warte(100); ok(!$('#ansicht').open, 'Ansicht ohne Foto'); await bis(() => $('#ansicht').open, 'Ansicht'); ok((await alle('fotos')).length === v + 1, 'Foto fehlt'); await tippe('#ansichtZu'); } finally { ImageCapture.prototype.takePhoto = alt; }
  });
  await test('Auslöser ist frei, ohne das ganze Bild zu öffnen', async () => {
    await bis(() => !$('#ausloeser').disabled, 'frei'); const alt = HTMLImageElement.prototype.decode, v = (await alle('fotos')).length; HTMLImageElement.prototype.decode = async function () { await warte(4000); return alt.call(this); };
    try { $('#ausloeser').click(); await bis(async () => (await alle('fotos')).length === v + 1 && !$('#ausloeser').disabled, 'frei', 2500); } finally { HTMLImageElement.prototype.decode = alt; }
    ok((await alle('fotos')).every(f => f.breite > 100 && f.hoehe > 100), 'Größe fehlt');
  });
  await test('Bildgröße aus dem Dateikopf, auch hochkant gedreht', async () => {
    const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d').fillRect(0, 0, 9, 9); const j = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg'))).arrayBuffer());
    for (const le of [false, true]) { const e = new DataView(new ArrayBuffer(36)); e.setUint16(0, 0xFFE1); e.setUint16(2, 34); [69, 120, 105, 102, 0, 0].forEach((x, i) => e.setUint8(4 + i, x)); e.setUint16(10, le ? 0x4949 : 0x4D4D); e.setUint16(12, 42, le); e.setUint32(14, 8, le); e.setUint16(18, 1, le); e.setUint16(20, 0x112, le); e.setUint16(22, 3, le); e.setUint32(24, 1, le); e.setUint16(28, 6, le);
      const b = new Blob([j.slice(0, 2), e.buffer, j.slice(2)], { type: 'image/jpeg' }), i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); const m = await FK.kopfMasse(b); ok(i.naturalWidth === 40 && m && m[0] === 40 && m[1] === 60, 'gedreht: ' + m); }
    const g = await FK.kopfMasse(new Blob([j])); ok(g[0] === 60 && g[1] === 40, 'gerade: ' + g); ok(await FK.kopfMasse(new Blob(['kein Bild'])) === null, 'Unsinn erkannt');
  });
  await test('Vorschaubilder: gespeichert, nicht im Paket, mit dem Foto gelöscht', async () => {
    await bis(async () => { const k = new Set((await alle('klein')).map(x => x.id)), f = await alle('fotos'); return f.length && f.every(x => k.has(x.id)); }, 'kleine Bilder'); const vor = await alle('fotos'); ok((await alle('klein')).every(k => k.blob.size > 0 && k.blob.size < 200000), 'zu groß');
    await tippe('#letztes'); await mehr('#ansichtWeg'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(() => !$('#ansicht').open, 'zu'); ok((await alle('fotos')).length === vor.length - 1 && (await alle('klein')).length === vor.length - 1, 'kleines Bild übrig');
    const weg = vor.find(x => x.id && true), da = (await alle('fotos')).map(x => x.id), tot = vor.find(x => !da.includes(x.id)); ok(weg && tot, 'Test'); await FK.klein(tot); await warte(200); ok(!(await alle('klein')).some(k => k.id === tot.id), 'gelöschtes Foto lebt als kleines Bild weiter');
  });
  await test('Umstellen des Speichers behält alte Daten', async () => {
    const auf = (v, f) => new Promise((res, rej) => { const o = indexedDB.open('umbauprobe', v); o.onupgradeneeded = e => f(o.result, e); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
    let d = await auf(1, x => { x.createObjectStore('besuche', { keyPath: 'id' }); x.createObjectStore('funde', { keyPath: 'id' }).createIndex('besuch', 'besuch'); for (const s of ['fotos', 'ton']) x.createObjectStore(s, { keyPath: 'id' }).createIndex('fund', 'fund'); });
    await new Promise(r => { const t = d.transaction('besuche', 'readwrite'); t.objectStore('besuche').put({ id: 'x', name: 'alt' }); t.oncomplete = r; }); d.close();
    d = await auf(2, (x, e) => FK.S.umbau(x, e.oldVersion)); const n = await new Promise(r => { d.transaction('besuche').objectStore('besuche').getAll().onsuccess = e => r(e.target.result); }); ok(n.length === 1 && n[0].name === 'alt' && d.objectStoreNames.contains('klein'), 'verloren'); d.close(); indexedDB.deleteDatabase('umbauprobe');
  });
  await test('Tippen speichert nicht bei jedem Buchstaben, die letzte Eingabe zählt', async () => {
    await tippe('#merken'); await tippe('#letztes'); await bis(() => $('#ansicht').open, 'Ansicht'); await warte(200); await marke(.5, .5); ok(!$('#karte .hoeren'), 'Anhören während der Aufnahme'); await warte(300);
    const alt = FK.S.put; let n = 0; FK.S.put = async (s, x) => { if (s === 'fotos') { n++; await warte(100); } return alt(s, x); };
    try { for (let i = 1; i <= 12; i++) { schreibe('#kName', 'Tante Probe'.slice(0, i)); await warte(5); } schreibe('#kGeboren', '1931'); await warte(700); } finally { FK.S.put = alt; }
    const p = (await alle('fotos')).flatMap(f => f.personen || []).find(x => x.meinungen[0].name === 'Tante Probe'); ok(p && p.meinungen[0].geboren === '1931', 'letzte Eingabe fehlt'); ok(n <= 3, n + ' Speichervorgänge'); await tippe('#kZu'); await tippe('#ansichtZu');
  });
  await test('Bekannte Namen: Vorschlag antippen, passend gefiltert, nie aus anderer Familie', async () => {
    await FK.S.put('besuche', { id: 'fremd', name: 'fremd', zeit: 1 }); await FK.S.put('funde', { id: 'ff', besuch: 'fremd', nr: 1, zeit: 1, name: '' }); await FK.S.put('fotos', { id: 'fp', fund: 'ff', zeit: 1, blob: new Blob(['x']), personen: [{ x: .5, y: .5, meinungen: [{ name: 'Fremder' }] }] });
    try { await tippe('#ausloeser'); await bis(() => !$('#ausloeser').disabled, 'Foto'); await tippe('#letztes'); await bis(() => $('#ansicht').open, 'Ansicht'); await warte(200); await marke(.3, .3); const v = () => $$('#kVorschlag button').map(k => k.textContent); await bis(() => v().length, 'Vorschläge'); passt('Karte mit Vorschlägen');
      ok(v().includes('Tante Probe, 1931') && v().some(x => /^Onkel Test/.test(x)) && v().includes('Otto') && !v().some(x => /Fremder/.test(x)) && v().length <= 6, v().join(' | '));
      schreibe('#kName', 'pro'); await bis(() => v().length === 1, 'Filter'); ok(v()[0] === 'Tante Probe, 1931', v().join()); $('#kVorschlag button').click(); await bis(() => $('#kName').value === 'Tante Probe' && $('#kGeboren').value === '1931', 'übernommen'); ok($('.marker').dataset.wie === 'vermutet' && !$$('#kVorschlag button').length, 'sicher oder Vorschlag noch da');
      await bis(async () => (await alle('fotos')).flatMap(f => f.personen || []).filter(x => x.meinungen[0].name === 'Tante Probe' && x.meinungen[0].geboren === '1931').length === 2, 'gespeichert'); await tippe('#kZu'); await marke(.7, .7); await warte(200); ok(!v().some(x => /Tante Probe/.test(x)), 'schon auf dem Foto'); await tippe('#kZu'); await tippe('#ansichtZu');
    } finally { await FK.S.besuchWeg('fremd'); }
  });
  await test('Gemerkte Stellen und Personen antippen spielt genau dort', async () => {
    await warte(6000); await tippe('#merken'); await warte(2300); await tippe('#fertig'); await bis(() => $('#fundListe .fund'), 'Liste'); $('#fundListe .fund').click(); await bis(() => $$('#fundTon .hoeren').length >= 4, 'Stellen'); passt('Eintrag mit Stellen'); const a = $('#fundTon audio');
    const sterne = $$('#fundTon .hoeren').filter(k => /★/.test(k.textContent)), k = sterne[sterne.length - 1], s = k.textContent.match(/(\d+):(\d\d)/), soll = +s[1] * 60 + +s[2]; ok(sterne.length === 2, 'Sterne: ' + sterne.length); ok($$('#fundTon .hoeren').some(x => /Tante Probe/.test(x.textContent)), 'Person fehlt');
    k.click(); await bis(() => !a.paused && a.currentTime > soll - 7, 'springt nicht: ' + a.currentTime + ' statt ' + soll); ok(a.currentTime < soll, 'zu spät: ' + a.currentTime); ok(k.getAttribute('aria-pressed') === 'true', 'nicht hervorgehoben'); k.click(); await bis(() => a.paused && k.getAttribute('aria-pressed') === 'false', 'hält nicht an');
    const f = (await alle('fotos')).sort((x, y) => x.zeit - y.zeit), i = $$('#fundFotos .foto').length - 1; $$('#fundFotos .foto')[i].click(); await bis(() => $('#ansicht').open && $('.marker'), 'Ansicht'); $('.marker').click(); await bis(() => sicht('#karte .hoeren'), 'Anhören auf der Karte'); passt('Karte mit Anhören'); $('#karte .hoeren').click(); await bis(() => !a.paused, 'spielt'); ok(f.length && $('#karte .hoeren').getAttribute('aria-pressed') === 'true', 'nicht hervorgehoben'); await tippe('#kZu'); await tippe('#ansichtZu'); await bis(() => a.paused, 'spielt nach dem Schließen weiter'); await tippe('#fundZurueck');
  });
  await test('Wenig Platz: Hinweis vor der Aufnahme, sonst keiner', async () => {
    const alt = navigator.storage.estimate; await tippe('#neuerEintrag'); await warte(200); ok(!sicht('#platz'), 'Hinweis ohne Grund'); await tippe('#wahlZu');
    Object.defineProperty(navigator.storage, 'estimate', { configurable: true, value: async () => ({ quota: 1e9, usage: 7e8 }) }); try { await tippe('#neuerEintrag'); await bis(() => sicht('#platz') && /300 MB/.test($('#platz').textContent), 'Hinweis'); passt('Auswahl mit Hinweis'); await tippe('#wahlZu'); } finally { delete navigator.storage.estimate; } ok(navigator.storage.estimate === alt, 'Test');
  });
  await test('Alles prüfen: ehrliches Ergebnis, nichts bleibt gespeichert', async () => {
    await tippe('#besuchZurueck'); await tippe('#einstellungenAuf'); const stand = async () => JSON.stringify(await Promise.all(['besuche', 'funde', 'fotos', 'ton', 'klein'].map(async s => (await alle(s)).length))), v = await stand(), mb = FK.PROBE_MB; FK.PROBE_MB = 10;
    const lauf = async () => { await tippe('#probe'); await bis(() => $('#probe').disabled, 'läuft'); ok($('#einstellungenZu').disabled, 'Zurück während der Probe'); await bis(() => !$('#probe').disabled, 'fertig', 20000); return $('#probeListe').textContent; };
    try { let t = await lauf(); passt('Probe'); ok(/Kamera: in Ordnung/.test(t) && /Mikrofon: in Ordnung/.test(t) && /Platz: in Ordnung/.test(t), t); ok(/Offline: /.test(t) && !/Alles bereit/.test(t), 'behauptet „bereit“ ohne Offline: ' + t); ok(!FK.strom(), 'Kamera noch an'); ok(await stand() === v, 'etwas blieb gespeichert');
      Object.defineProperty(navigator.serviceWorker, 'controller', { configurable: true, value: {} }); t = await lauf(); ok(/Alles bereit/.test(t), t);
      const put = FK.S.put; FK.S.put = async () => { throw new DOMException('voll', 'QuotaExceededError'); }; try { t = await lauf(); } finally { FK.S.put = put; } ok(/Platz: zu wenig/.test(t) && !/Alles bereit/.test(t), t); ok(await stand() === v, 'Rest nach vollem Speicher');
      const g = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('nein', 'NotAllowedError'); }; try { t = await lauf(); } finally { navigator.mediaDevices.getUserMedia = g; } ok(/nicht erlaubt/.test(t) && !/Alles bereit/.test(t), t);
    } finally { FK.PROBE_MB = mb; delete navigator.serviceWorker.controller; } await tippe('#einstellungenZu');
  });
  /* ---- Fassung 1.0: Stammbaum, alles erfunden, wieder ein eigener Teil ---- */
  dran = teil === 2;
  const gibDatei = (inhalt, name = 'Stammbaum-Test.json') => { const dt = new DataTransfer(); dt.items.add(new File([inhalt], name, { type: 'application/json' })); $('#baumDatei').files = dt.files; $('#baumDatei').dispatchEvent(new Event('change')); };
  const BAUM = { fundkiste_stammbaum: 2, personen: [{ id: '99', name: 'Georg Fern', geboren: '1900', zusatz: 'Vater von Nah', auch: '' }, { id: '14', name: 'Georg Täster', geboren: '1897', zusatz: 'Vater von Frida Täster', auch: '' }, { id: '28', name: 'Georg Täster', geboren: '1859', zusatz: 'Vater von Georg Täster', auch: '' }, { id: '15', name: 'Anna Probst', geboren: '1898', zusatz: 'Mutter von Frida Täster', auch: 'Anna Täster; Annele' }, { id: 'x', name: '<img src=x onerror=window.BOESE3=1>', geboren: '', zusatz: '', auch: '' }],
    familien: [{ id: 'baum', name: 'Baumfamilie', personen: ['14', '28', '15', 'x', 'gibtsnicht'], fragen: ['Wer war der Müller?', 'Wo stand das Haus?', 'Wer hat Bilder?', 'Gibt es Briefe?', 'Wer war der Müller?'] }, { id: 'fern', name: 'Fernfamilie', personen: ['99'], fragen: [] }] };
  const karten = () => $$('.besuchKarte'), karteVon = t => karten().find(k => k.textContent.startsWith(t)), baumB = async () => (await alle('besuche')).find(x => x.name === 'Baumfamilie');
  await test('Stammbaum nur in den Einstellungen: falsche Datei ändert nichts, richtige legt die Familien an', async () => {
    await warte(300); await tippe('#einstellungenAuf'); await bis(() => sicht('#baumLaden'), 'Knopf'); passt('Einstellungen mit Stammbaum'); ok(!$('#besuch #baumLaden') && !$('#familie #baumLaden'), 'auch anderswo');
    for (const x of ['kein json', '{}', '[]', 'null', '{"fundkiste_stammbaum":1,"personen":[{"id":"1","name":"A"}]}', '{"fundkiste_stammbaum":2,"personen":[],"familien":[]}', '{"fundkiste_stammbaum":2,"personen":[{"id":"1","name":"A"}]}', '{"fundkiste_stammbaum":99,"personen":[{"id":"1","name":"A"}]}']) { $('#meldung').hidden = true; gibDatei(x); await bis(() => sicht('#meldung') && /Stammbaum/.test($('#meldung').textContent), 'Meldung zu ' + x); ok(!(await alle('besuche')).length && !(await alle('ablage')).length, 'geändert durch ' + x); }
    $('#meldung').hidden = true; gibDatei(JSON.stringify(BAUM)); await bis(() => sicht('#start') && karten().length === 2, 'Familien auf der Startseite'); passt('Start mit Familien'); ok(/^Baumfamilie/.test(karten()[0].textContent) && /noch leer/.test(karten()[0].textContent) && !$('.stempel') && !sicht('#erinnerung'), karten()[0].textContent);
    await warte(300); await tippe('#einstellungenAuf'); await bis(() => sicht('#baumDa'), 'eingelesen'); ok(!sicht('#baumLaden') && /2 Familien/.test($('#baumDa').textContent) && /5 Personen/.test($('#baumDa').textContent), $('#baumDa').textContent); gibDatei(JSON.stringify(BAUM)); await bis(() => sicht('#start'), 'noch einmal'); await warte(300); ok((await alle('besuche')).length === 2 && (await baumB()).fragen.length === 4, 'doppelt angelegt');
    await FK.S.put('besuche', { ...(await baumB()), zeit: 1000 }); await tippe('#einstellungenAuf'); await warte(300); await tippe('#einstellungenZu'); await warte(300); karteVon('Baumfamilie').click(); await bis(() => sicht('#neuerEintrag'), 'Familie'); passt('vorbereitete Familie');
    await bis(() => $$('#fragenListe .haken').length, 'Fragen'); ok($$('#fragenListe .haken').length === 3 && $('#neuerEintrag').getBoundingClientRect().top < 160, 'nicht nur drei'); await tippe('#alleFragen'); ok($$('#fragenListe .haken').length === 4 && !sicht('#alleFragen'), 'nicht alle'); passt('alle Fragen');
  });
  await test('Stammbaum auf dem Foto: Suche, Zusatz, Nummer, gleiche Namen', async () => {
    await eintrag('#nurFotos'); await bis(() => $('#lage').dataset.lage === 'ohne' && $('#bild').videoWidth > 0, 'Kamera'); await warte(300); await tippe('#ausloeser'); await bis(() => sicht('#letztes') && !$('#ausloeser').disabled, 'Foto'); await tippe('#letztes'); await bis(() => $('#ansicht').open, 'Ansicht'); await warte(200);
    const v = () => $$('#kVorschlag button').map(k => k.textContent), nimm = t => $$('#kVorschlag button').find(k => k.textContent.includes(t)).click(), pers = async () => (await alle('fotos')).filter(f => f.personen).sort((a, b) => a.zeit - b.zeit).pop().personen;
    await marke(.2, .3); await bis(() => v().length === 5, 'Vorschläge: ' + v().join(' | ')); ok((await baumB()).zeit > 1e12, 'Datum nicht vom ersten Eintrag'); passt('Karte mit Stammbaum'); ok($$('#kVorschlag button').every(k => k.getBoundingClientRect().width >= 130), 'Vorschläge zu schmal'); ok(innerWidth - $('#ansichtZu').getBoundingClientRect().right < 40, 'Fertig springt nach links'); ok(!window.BOESE3 && !$('#karte img'), 'ausgeführt'); ok(/Fern/.test(v()[4]), 'eigene Familie nicht zuerst: ' + v().join(' | ')); ok(v().some(x => /1897/.test(x) && /Vater von Frida Täster/.test(x)), v().join(' | '));
    schreibe('#kName', 'taster ge'); ok(v().length === 2, 'ohne Punkte, Reihenfolge egal: ' + v().join(' | ')); schreibe('#kName', 'annele'); ok(v().length === 1 && /Anna Probst/.test(v()[0]), 'Rufname'); schreibe('#kName', 'Anna T'); ok(v().length === 1, 'Ehename'); schreibe('#kName', 'Georg');
    nimm('1897'); await bis(() => $('#kGeboren').value === '1897' && $('#kName').value === 'Georg Täster', 'übernommen'); ok(/Vater von Frida/.test($('#karte .stamm').textContent), 'Zusatz fehlt'); await bis(async () => (await pers())[0]?.meinungen[0].stamm === '14', 'Nummer'); await tippe('#kZu');
    await marke(.7, .3); ok(v().some(x => /1859/.test(x)) && !v().some(x => /1897/.test(x)), 'Vater und Sohn: ' + v().join(' | ')); nimm('1859'); await bis(() => $('#kGeboren').value === '1859', 'Vater'); schreibe('#kName', 'Anna'); nimm('Anna Probst'); await bis(() => $('#kGeboren').value === '1898', 'altes Geburtsjahr blieb: ' + $('#kGeboren').value); schreibe('#kGeboren', 'um 1900');
    await bis(async () => { const m = (await pers())[1]?.meinungen[0]; return m && m.stamm === '15' && m.geboren === 'um 1900'; }, 'eigenes Jahr'); schreibe('#kName', 'Anna Probst jun.'); await bis(async () => !(await pers())[1].meinungen[0].stamm, 'Nummer blieb trotz anderem Namen'); schreibe('#kName', ''); schreibe('#kName', 'annele'); nimm('Anna Probst'); await bis(async () => (await pers())[1].meinungen[0].geboren === 'um 1900', 'eigenes Jahr überschrieben'); await tippe('#kZu'); await tippe('#ansichtZu'); await tippe('#fertig');
  });
  await test('Gehört zu: wählen, frei schreiben, entfernen, im Paket', async () => {
    await tippe('#fundListe .fund'); await bis(() => sicht('#gehoert'), 'Feld'); const da = () => $$('#gehoertListe button').map(k => k.textContent), v = () => $$('#gehoertTipps button'), f = async () => (await alle('funde')).find(x => (x.gehoert || []).length || x.nr === 1); ok(!v().length && !da().length, 'Vorschläge ohne Eingabe');
    schreibe('#gehoert', 'geor'); await bis(() => v().length === 4, 'drei und frei: ' + v().map(k => k.textContent)); passt('Gehört zu'); v()[0].click(); await bis(() => da().length === 1 && $('#gehoert').value === '', 'gewählt'); ok(!v().length, 'Vorschläge bleiben stehen');
    schreibe('#gehoert', '<b>Nachbar'); await bis(() => v().length === 1, 'frei'); v()[0].click(); await bis(() => da().length === 2, 'frei gewählt'); ok(!$('#gehoertListe b'), 'ausgeführt'); schreibe('#gehoert', 'Rest'); await tippe('#fundZurueck'); await bis(async () => ((await f()).gehoert || []).length === 3, 'Angefangenes verloren'); await tippe('#fundListe .fund'); await bis(() => da().length === 3, 'wieder da'); $$('#gehoertListe button')[1].click(); await bis(async () => (await f()).gehoert.length === 2, 'entfernt'); passt('Gehört zu gewählt'); await tippe('#fundZurueck');
    const t = await (await FK.packe(await baumB()))[0].text(); ok(/"gehoert": \[\s*\{\s*"name": "Georg Täster",\s*"geboren": "1897",\s*"stamm": "14"/.test(t), 'gehoert'); ok(/"stamm": "15"/.test(t) && !t.includes('Annele'), 'Paket');
    await tippe('#besuchZurueck'); await warte(300); await tippe('#einstellungenAuf'); await tippe('#baumDa'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageNein').click(); await warte(150); ok(sicht('#baumDa'), 'trotz Nein weg'); await tippe('#baumDa'); await bis(() => $('#frage').open, 'Nachfrage'); $('#frageJa').click(); await bis(() => sicht('#baumLaden') && !sicht('#baumDa'), 'entfernt'); ok(!(await alle('ablage')).length && (await alle('besuche')).length === 2 && (await baumB()).fragen.length === 4 && (await f()).gehoert.length === 2, 'zu viel entfernt');
  });
  await test('Anderes markieren: Haus statt Person, eckig, im Paket, kein Namensvorschlag', async () => {
    await tippe('#einstellungenZu'); await warte(300); karteVon('Baumfamilie').click(); await tippe('#fundListe .fund'); await bis(() => $('#fundFotos .plus'), 'Plus am Foto'); passt('Eintrag mit Plus'); const pers = async () => (await alle('fotos'))[0].personen;
    $('#fundFotos .plus').click(); await bis(() => $('#ansicht').open && sicht('#setzen'), 'direkt zum Markieren'); await warte(200); aufBild(.22, .32); await bis(() => sicht('#karte'), 'neben vorhandener'); await bis(async () => (await pers()).length === 3, 'dritte Markierung'); await tippe('#kAnderes'); await bis(() => !sicht('#kGeboren') && /Was ist das/.test($('#karte').textContent), 'Felder'); passt('Karte Anderes'); schreibe('#kName', 'Scheune'); schreibe('#kNotiz', 'abgerissen');
    await bis(async () => { const q = (await pers())[2]; return q.art === 'sache' && q.meinungen[0].name === 'Scheune' && q.meinungen[0].notiz === 'abgerissen'; }, 'gespeichert'); ok($$('.marker')[2].dataset.wie === 'sache', $$('.marker')[2].dataset.wie); await tippe('#kZu'); ok($$('#markenListe button').length === 3 && /3.*Scheune/.test($$('#markenListe button')[2].textContent), 'Liste'); await marke(.5, .8); await warte(300); ok(!$$('#kVorschlag button').some(k => /Scheune/.test(k.textContent)), 'Haus als Person vorgeschlagen'); await tippe('#kWeg'); await bis(() => $('#frage').open, 'Frage'); $('#frageJa').click(); await bis(async () => (await pers()).length === 3, 'weg'); await tippe('#ansichtZu');
    ok(/"art": "sache"/.test(await (await FK.packe(await baumB()))[0].text()), 'Paket');
  });
  await fetch('/ergebnis?' + (n + 3 * teil), { method: 'POST', body: JSON.stringify(erg) });
})();
