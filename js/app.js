'use strict';
FK.FASSUNG = '0.4';
(() => {
  const $ = s => document.querySelector(s), S = FK.S; let besuch, fund, meldeUhr, adressen = [];
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const url = b => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  const seite = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; adressen.forEach(u => URL.revokeObjectURL(u)); adressen = []; for (const l of ['#fundListe', '#fundFotos', '#fundTon', '#paketListe']) $(l).replaceChildren(); scrollTo(0, 0); };
  const tag = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  const anz = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const nachZeit = (a, b) => a.zeit - b.zeit;
  const vorschau = (img, blob) => { img.src = url(blob); img.alt = ''; img.loading = 'lazy'; };
  FK.melde = t => { $('#meldung').textContent = t; $('#meldung').hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { $('#meldung').hidden = true; }, 7000); };
  $('#meldung').onclick = () => { $('#meldung').hidden = true; };
  const an = (id, f) => { const k = $(id); k.onclick = async () => { if (k.dataset.beschaeftigt) return; k.dataset.beschaeftigt = 1; try { await f(); } catch (e) { console.error(e); FK.melde('Das hat nicht geklappt: ' + (e.message || e)); } finally { delete k.dataset.beschaeftigt; } }; };
  const frage = text => new Promise(res => { $('#frageText').textContent = text; const d = $('#frage'), zu = a => { d.onclose = null; d.close(); res(a); }; $('#frageJa').onclick = () => zu(true); $('#frageNein').onclick = () => zu(false); d.onclose = () => res(false); d.showModal(); });
  const geaendert = async (mitFund = true) => { besuch.geaendert = Date.now(); await S.put('besuche', besuch); if (mitFund) { fund.geaendert = Date.now(); await S.put('funde', fund); } };
  /* Der Sendestand steht an jedem Fund. „Gesendet“ heißt: übergeben und seitdem nicht geändert. */
  const gesendet = f => !!f.gesendet && f.gesendet >= (f.geaendert || 0);
  const offene = async b => (await S.alle('funde', 'besuch', b.id)).filter(f => !gesendet(f)).length;
  FK.umstellen = async () => { for (const b of await S.alle('besuche')) { if (b.jeFund) continue; if (b.gesendet && b.gesendet >= (b.geaendert || 0)) for (const f of await S.alle('funde', 'besuch', b.id)) { f.gesendet = b.gesendet; await S.put('funde', f); } b.jeFund = true; await S.put('besuche', b); } };

  const zeigMikro = () => { const v = FK.verstaerkt(); $('#mikrofon').setAttribute('aria-pressed', v); $('#mikrofon').textContent = 'Mikrofon: ' + (v ? 'verstärkt' : 'normal'); };
  const zeigArt = () => { for (const k of document.querySelectorAll('.arten button')) k.setAttribute('aria-pressed', k.dataset.art === fund.art); };
  async function zeigStart() {
    seite('start'); zeigMikro(); let offen = 0; const l = $('#besuchListe'); l.replaceChildren();
    for (const b of (await S.alle('besuche')).sort((a, c) => c.zeit - a.zeit)) {
      const n = (await S.alle('funde', 'besuch', b.id)).length, k = el('button', 'besuchKarte'), d = el('div'), o = await offene(b), g = n && !o; if (o) offen++; d.append(el('span', 'hand', b.name), el('small', '', `${tag(b.zeit)}, ${anz(n, 'Fund', 'Funde')}`)); k.append(d, el('span', 'stempel' + (g ? ' ja' : ''), g ? 'gesendet' : o < n ? 'zum Teil' : 'nur hier')); k.onclick = () => { besuch = b; zeigBesuch(); }; l.append(k);
    }
    $('#erinnerung').hidden = !offen; $('#erinnerung').textContent = offen === 1 ? 'Ein Besuch ist noch nicht ganz gesendet. Bitte bald senden.' : `${offen} Besuche sind noch nicht ganz gesendet. Bitte bald senden.`;
  }
  async function zeigBesuch() {
    seite('besuch'); $('#besuchTitel').textContent = besuch.name; const funde = (await S.alle('funde', 'besuch', besuch.id)).sort((a, b) => b.nr - a.nr), karten = [];
    for (const f of funde) {
      const fotos = (await S.alle('fotos', 'fund', f.id)).sort(nachZeit), toene = await S.aufnahmen(f.id), sek = toene.reduce((s, t) => s + (t.ende - t.start) / 1000, 0), k = el('button', 'fund'), d = el('div'); let i;
      if (fotos.length) { i = el('span', 'abzug'); const b = el('img'); vorschau(b, fotos[0].blob); i.append(b); } else i = el('span', 'leer', 'Ton');
      d.append(el('span', 'nr', `Nr. ${f.nr}${f.art ? ', ' + f.art : ''}`)); if (f.name) d.append(el('span', 'hand', f.name)); d.append(el('small', '', `${anz(fotos.length, 'Foto', 'Fotos')}, ${toene.length ? `Ton ${Math.floor(sek / 60)}:${String(Math.round(sek % 60)).padStart(2, '0')}` : 'ohne Ton'}${gesendet(f) ? ', gesendet' : ''}`)); if (f.klaeren) d.append(el('span', 'marke', 'Noch klären'));
      k.append(i, d); k.onclick = () => { fund = f; zeigFund(); }; karten.push(k);
    }
    $('#fundListe').replaceChildren(...karten); $('#senden').disabled = !funde.length;
  }
  async function zeigFund() {
    seite('fund'); $('#fundTitel').textContent = 'Nr. ' + fund.nr; $('#fundName').value = fund.name || ''; $('#klaeren').setAttribute('aria-pressed', !!fund.klaeren); zeigArt();
    const fotos = (await S.alle('fotos', 'fund', fund.id)).sort(nachZeit), weg = { foto: 'in der App', iphone: 'iPhone-Kamera', videobild: 'nur Videobild' };
    $('#fundFotos').replaceChildren(...fotos.map((f, i) => { const g = el('figure'), a = el('span', 'abzug'), b = el('img'), x = el('button', 'knopf leise weg', 'Löschen'), r = el('button', 'knopf leise', 'Rückseite'); r.setAttribute('aria-pressed', !!f.rueckseite); a.append(b); vorschau(b, f.blob);
      r.onclick = async () => { f.rueckseite = !f.rueckseite; await S.put('fotos', f); await geaendert(); r.setAttribute('aria-pressed', f.rueckseite); }; b.alt = 'Foto ' + (i + 1);
      x.onclick = async () => { if (await frage(`Foto ${i + 1} löschen?`)) { await S.del('fotos', f.id); await geaendert(); zeigFund(); } };
      g.append(a, el('figcaption', '', weg[f.weg]), r, x); return g; }));
    $('#fundTon').replaceChildren(...(await S.aufnahmen(fund.id)).map(t => { const a = el('audio'); a.controls = true; a.preload = 'metadata'; a.src = url(t.blob); return a; }));
  }
  FK.zaehle = async () => { $('#zahlFotos').textContent = anz((await S.alle('fotos', 'fund', fund.id)).length, 'Foto', 'Fotos') + ' in diesem Fund'; };

  /* Kleines Bild neben dem Auslöser, antippen zeigt es groß */
  let letztes, letzteUrl;
  FK.zeigLetztes = f => { letztes = f; if (letzteUrl) URL.revokeObjectURL(letzteUrl); letzteUrl = f ? URL.createObjectURL(f.blob) : ''; $('#letztes').hidden = !f; if (f) $('#letztes img').src = letzteUrl; };
  const letztesLaden = async () => FK.zeigLetztes((await S.alle('fotos', 'fund', fund.id)).sort(nachZeit).pop());
  async function nimmAuf(kamera, neu, mitTon = true) {
    if (neu) { const nr = Math.max(besuch.letzteNr || 0, 0) + 1; fund = { id: S.id(), besuch: besuch.id, nr, zeit: Date.now(), name: '', klaeren: false }; besuch.letzteNr = nr; await S.put('funde', fund); }
    await geaendert(); seite('aufnahme'); $('#aufTitel').textContent = 'Nr. ' + fund.nr; $('#zahlFotos').textContent = ''; zeigArt(); if (kamera) { await FK.zaehle(); await letztesLaden(); }
    try { await FK.beginne(fund, kamera, mitTon); }
    catch (e) { await raeumLeerenFund(); await zeigBesuch(); FK.melde(e.name === 'NotAllowedError' ? 'Kamera oder Mikrofon ist nicht erlaubt. App schließen, neu öffnen und „Erlauben“ antippen.' : 'Kamera oder Mikrofon startet nicht: ' + (e.message || e.name)); }
  }
  async function raeumLeerenFund() { if (!(await S.alle('fotos', 'fund', fund.id)).length && !(await S.alle('ton', 'fund', fund.id)).length) { if (besuch.letzteNr === fund.nr) { besuch.letzteNr--; await S.put('besuche', besuch); } await S.fundWeg(fund.id); } }

  an('#neuerBesuch', () => { seite('anlegen'); $('#besuchName').value = ''; $('#besuchName').focus(); });
  an('#anlegenZurueck', zeigStart); an('#besuchZurueck', zeigStart); an('#fundZurueck', async () => { await nameSichern(); await zeigBesuch(); }); an('#sendenZurueck', () => { FK.fertigePakete = null; return zeigBesuch(); });
  an('#besuchAnlegen', async () => { const zeit = Date.now(); besuch = { id: S.id(), name: $('#besuchName').value.trim().slice(0, 80) || 'Besuch', zeit, geaendert: zeit, jeFund: true }; await S.put('besuche', besuch); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); await zeigBesuch(); });
  an('#neuerFund', () => nimmAuf(true, true)); an('#nurErzaehlen', () => nimmAuf(false, true)); an('#nurFotos', () => nimmAuf(true, true, false)); an('#ergaenzen', async () => { await nameSichern(); await nimmAuf(true, false); }); an('#ergaenzenFotos', async () => { await nameSichern(); await nimmAuf(true, false, false); });
  an('#fertig', async () => { await FK.beende(); await geaendert(); await raeumLeerenFund(); await zeigBesuch(); });
  an('#ausloeser', async () => { const k = $('#ausloeser'); k.disabled = true; try { await FK.foto(); } finally { k.disabled = false; } });
  an('#objektiv', FK.objektiv); an('#rueckseite', FK.rueckseite); an('#mikrofon', () => { FK.verstaerkt(!FK.verstaerkt()); zeigMikro(); });
  for (const k of document.querySelectorAll('.arten button')) k.onclick = async () => { fund.art = fund.art === k.dataset.art ? '' : k.dataset.art; zeigArt(); try { await S.put('funde', fund); await geaendert(); } catch { FK.melde('Nicht gespeichert. Ist der Speicher voll?'); } };
  an('#letztes', () => { $('#lupe img').src = letzteUrl; $('#lupeText').textContent = letztes.rueckseite ? 'Rückseite' : 'Scharf? Spiegelt nichts?'; $('#lupe').showModal(); });
  an('#lupeZu', () => $('#lupe').close());
  an('#lupeWeg', async () => { if (!await frage('Dieses Foto löschen?')) return; await S.del('fotos', letztes.id); $('#lupe').close(); await FK.zaehle(); await letztesLaden(); });
  /* iPhone-Kamera: Das Feld öffnet sich beim Antippen, der Ton wird davor sauber gespeichert. */
  $('#besteDatei').onclick = () => { FK.besteQualitaetStart(); };
  $('#besteDatei').onchange = async e => { const d = e.target.files[0]; await FK.besteQualitaetEnde(d); e.target.value = ''; };
  $('#besteDatei').addEventListener('cancel', () => FK.besteQualitaetEnde());
  const nameSichern = async () => { const n = $('#fundName').value.trim().slice(0, 80); if (n === (fund.name || '')) return; fund.name = n; await S.put('funde', fund); await geaendert(); };
  $('#fundName').onchange = nameSichern;
  an('#klaeren', async () => { fund.klaeren = !fund.klaeren; $('#klaeren').setAttribute('aria-pressed', fund.klaeren); await S.put('funde', fund); await geaendert(); });
  an('#fundLoeschen', async () => { if (await frage(`Fund ${fund.nr} mit allen Fotos und dem Ton löschen?\nDas lässt sich nicht rückgängig machen.`)) { await S.fundWeg(fund.id); await geaendert(false); await zeigBesuch(); } });
  an('#besuchLoeschen', async () => { const n = (await S.alle('funde', 'besuch', besuch.id)).length, o = await offene(besuch); if (await frage((n && !o ? 'Liegen alle Pakete sicher auf dem Mac?' : o < n ? `Achtung: ${o === 1 ? 'Ein Fund ist' : o + ' Funde sind'} noch nicht gesendet.` : 'Achtung: Dieser Besuch ist noch nicht gesendet.') + `\n„${besuch.name}“ mit allen Funden löschen? Das lässt sich nicht rückgängig machen.`)) { await S.besuchWeg(besuch.id); await zeigStart(); } });
  /* Übergeben wird über das Teilen-Fenster: AirDrop oder „In Dateien sichern“ (iCloud Drive). Erst danach wird der Stand vermerkt. */
  const uebergib = async (dateien, stand) => {
    try {
      if (navigator.canShare && navigator.canShare({ files: dateien })) await navigator.share({ files: dateien });
      else for (const d of dateien) { const a = el('a'); a.href = url(d); a.download = d.name; a.click(); }
    } catch (e) { if (e.name !== 'AbortError') FK.melde('Senden hat nicht geklappt. Bitte noch einmal: ' + (e.message || e.name)); return false; }
    for (const d of dateien) for (const { id } of d.funde) { const f = await S.get('funde', id); if (f) { f.gesendet = stand; await S.put('funde', f); } }
    return true;
  };
  async function zeigVersand(alles) {
    seite('versand'); $('#allesNochmal').hidden = true; $('#wege').hidden = true; $('#packStand').textContent = 'Wird gepackt …'; FK.fertigePakete = null; const stand = Date.now();
    const p = await FK.packe(besuch, FK.GRENZE, (i, n) => { $('#packStand').textContent = n > 1 ? `Paket ${i} von ${n} wird gepackt …` : 'Wird gepackt …'; }, alles ? undefined : f => !gesendet(f));
    const knoepfe = p.map((datei, i) => { const mb = (datei.size / 1e6).toFixed(1).replace('.', ','), a = datei.funde[0].nr, e = datei.funde[datei.funde.length - 1].nr, text = `Fund ${a}${e > a ? ' bis ' + e : ''} senden (${mb} MB)`, k = el('button', 'knopf gruen gross paket', text);
      k.fertig = () => { k.textContent = `Übergeben. ${text.replace('senden', 'noch einmal senden')}`; k.className = 'knopf leise gross paket'; };
      k.onclick = async () => { if (k.dataset.beschaeftigt) return; k.dataset.beschaeftigt = 1; try { if (await uebergib([datei], stand)) k.fertig(); } catch (e) { FK.melde('Nicht vermerkt: ' + (e.message || e)); } finally { delete k.dataset.beschaeftigt; } }; return k; });
    if (p.length > 1) { const k = el('button', 'knopf leise', 'Alle auf einmal (für iCloud Drive)'); k.id = 'alleAufEinmal'; k.onclick = async () => { if (await uebergib(p, stand)) knoepfe.forEach(x => x.fertig()); }; knoepfe.push(k); }
    $('#packStand').textContent = !p.length ? 'Alles ist schon gesendet.' : p.length > 1 ? `${p.length} Pakete. Mit AirDrop eines nach dem anderen senden.` : 'Das Paket ist fertig.';
    $('#paketListe').replaceChildren(...knoepfe); $('#wege').hidden = !p.length; $('#allesNochmal').hidden = alles || !(await S.alle('funde', 'besuch', besuch.id)).some(gesendet); FK.fertigePakete = p;
  }
  an('#senden', () => zeigVersand(false)); an('#allesNochmal', () => zeigVersand(true));

  $('#fassung').textContent = FK.FASSUNG; $('#hinweisInstall').hidden = navigator.standalone !== false;
  if ('serviceWorker' in navigator && !/^\/test/.test(location.pathname)) {
    /* Steuert der Service Worker die Seite schon, liegt alles im Zwischenspeicher, auch ohne Netz. */
    const bereit = () => { $('#offline').textContent = 'Bereit für offline.'; }, da = !!navigator.serviceWorker.controller; if (da) bereit();
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(bereit).catch(() => { if (!da) $('#offline').textContent = 'Offline noch nicht bereit. Einmal mit Internet öffnen.'; });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (da) $('#offline').textContent = 'Neue Fassung geladen. Schließ die App einmal und öffne sie neu.'; });
  }
  FK.umstellen().then(zeigStart).catch(e => FK.melde('Der Speicher lässt sich nicht öffnen: ' + e.message));
})();
