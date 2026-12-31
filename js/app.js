'use strict';
FK.FASSUNG = '0.7';
(() => {
  const $ = s => document.querySelector(s), S = FK.S; let besuch, fund, meldeUhr, adressen = [];
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const url = b => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  const seite = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; adressen.forEach(u => URL.revokeObjectURL(u)); adressen = []; for (const l of ['#fundListe', '#fundFotos', '#fundTon', '#paketListe', '#fragenListe', '#fragenBlatt']) $(l).replaceChildren(); scrollTo(0, 0); };
  const tag = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  const anz = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const nachZeit = (a, b) => a.zeit - b.zeit;
  const vorschau = (img, blob) => { img.src = url(blob); img.alt = ''; img.loading = 'lazy'; };
  FK.melde = t => { $('#meldung').textContent = t; $('#meldung').hidden = false; clearTimeout(meldeUhr); meldeUhr = setTimeout(() => { $('#meldung').hidden = true; }, 7000); };
  $('#meldung').onclick = () => { $('#meldung').hidden = true; };
  const an = (id, f) => { const k = $(id); k.onclick = async () => { if (k.dataset.beschaeftigt) return; k.dataset.beschaeftigt = 1; try { await f(); } catch (e) { console.error(e); FK.melde('Das hat nicht geklappt: ' + (e.message || e)); } finally { delete k.dataset.beschaeftigt; } }; };
  const frage = text => new Promise(res => { $('#frageText').textContent = text; const d = $('#frage'), zu = a => { d.onclose = null; d.close(); res(a); }; $('#frageJa').onclick = () => zu(true); $('#frageNein').onclick = () => zu(false); d.onclose = () => res(false); d.showModal(); });
  const geaendert = async (mitFund = true) => { besuch.geaendert = Date.now(); await S.put('besuche', besuch); if (mitFund) { fund.geaendert = Date.now(); await S.put('funde', fund); } };
  /* Ob ein Paket ankam, kann die App nicht wissen. „Angekommen“ setzt nur der Mensch, der am Mac nachgesehen hat. */
  const daMac = f => !!f.angekommen && f.angekommen >= (f.geaendert || 0);
  /* Wurden „Wer ist dabei“ oder Fragen nach dem Senden geändert, muss der letzte Eintrag noch einmal mit. */
  const offeneFunde = async b => { const alle = (await S.alle('funde', 'besuch', b.id)).sort((x, y) => x.nr - y.nr), o = alle.filter(f => !daMac(f)); if (!o.length && alle.length && (b.infoZeit || 0) > Math.max(...alle.map(f => f.angekommen || 0))) o.push(alle[alle.length - 1]); return o; };
  const offene = async b => (await offeneFunde(b)).length;

  const zeigMikro = () => { const v = FK.verstaerkt(); $('#mikrofon').setAttribute('aria-pressed', v); $('#mikrofon').textContent = 'Mikrofon: ' + (v ? 'verstärkt' : 'normal'); };
  const zeigArt = () => { for (const k of document.querySelectorAll('.arten button')) k.setAttribute('aria-pressed', k.dataset.art === fund.art); };
  /* Wie in anderen Apps: von rechts nach links wischen, dann „Löschen“ antippen. Wischen allein löscht nie. */
  let offeneKarte = null;
  const wischbar = (k, loesche) => {
    const w = el('div', 'wisch'), x = el('button', 'wischWeg', 'Löschen'), BREIT = 104; let start = null, zieht = false, schlucke = false;
    const zu = () => { w.classList.remove('offen'); k.style.transform = ''; if (offeneKarte === zu) offeneKarte = null; };
    const auf = () => { if (offeneKarte && offeneKarte !== zu) offeneKarte(); offeneKarte = zu; w.classList.add('offen'); k.style.transform = `translateX(-${BREIT}px)`; };
    k.addEventListener('pointerdown', e => { schlucke = false; zieht = false; start = e.isPrimary ? { x: e.clientX, y: e.clientY, war: w.classList.contains('offen') } : null; });
    k.addEventListener('pointermove', e => { if (!start) return; const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!zieht) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { start = null; return; } if (Math.abs(dx) < 10) return; zieht = schlucke = true; w.classList.add('zieht'); try { k.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ } }
      k.style.transform = `translateX(${Math.max(-BREIT, Math.min(0, dx - (start.war ? BREIT : 0)))}px)`; });
    const ende = (e, abbruch) => { w.classList.remove('zieht'); if (start && zieht) { const weg = e.clientX - start.x - (start.war ? BREIT : 0); if (abbruch ? start.war : weg < -BREIT / 2) auf(); else zu(); } start = null; zieht = false; };
    k.addEventListener('pointerup', e => ende(e, false)); k.addEventListener('pointercancel', e => ende(e, true));
    k.addEventListener('click', e => { if (schlucke || w.classList.contains('offen')) { if (!schlucke) zu(); schlucke = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    x.onclick = async () => { if (x.disabled) return; x.disabled = true; try { if (await loesche()) { if (offeneKarte === zu) offeneKarte = null; w.remove(); } else zu(); } catch (e) { FK.melde('Nicht gelöscht: ' + (e.message || e)); } finally { x.disabled = false; } };
    w.append(x, k); return w;
  };
  async function zeigStart() {
    seite('start'); zeigMikro(); let offen = 0; const l = $('#besuchListe'); l.replaceChildren();
    for (const b of (await S.alle('besuche')).sort((a, c) => c.zeit - a.zeit)) {
      const n = (await S.alle('funde', 'besuch', b.id)).length, k = el('button', 'besuchKarte'), d = el('div'), o = await offene(b), g = n && !o; if (o) offen++; d.append(el('span', 'hand', b.name), el('small', '', `${tag(b.zeit)}, ${anz(n, 'Eintrag', 'Einträge')}`)); k.append(d, el('span', 'stempel' + (g ? ' ja' : ''), g ? 'auf dem Mac' : o < n ? 'zum Teil' : 'nur hier')); k.onclick = () => { besuch = b; zeigBesuch(); }; l.append(wischbar(k, async () => { if (await offene(b) && !await loeschFrage(b)) return false; await S.besuchWeg(b.id); await zeigStart(); return true; }));
    }
    $('#erinnerung').hidden = !offen; $('#erinnerung').textContent = offen === 1 ? 'Eine Familie ist noch nicht sicher auf dem Mac. Bitte bald senden.' : `${offen} Familien sind noch nicht sicher auf dem Mac. Bitte bald senden.`;
  }
  async function zeigBesuch() {
    seite('besuch'); $('#besuchTitel').textContent = besuch.name; const funde = (await S.alle('funde', 'besuch', besuch.id)).sort((a, b) => b.nr - a.nr), karten = [];
    for (const f of funde) {
      const fotos = (await S.alle('fotos', 'fund', f.id)).sort(nachZeit), toene = await S.aufnahmen(f.id), sek = toene.reduce((s, t) => s + (t.ende - t.start) / 1000, 0), k = el('button', 'fund'), d = el('div'); let i;
      if (fotos.length) { i = el('span', 'abzug'); const b = el('img'); vorschau(b, fotos[0].blob); i.append(b); } else i = el('span', 'leer', 'Ton');
      d.append(el('span', 'nr', `Nr. ${f.nr}${f.art ? ', ' + f.art : ''}`)); if (f.name) d.append(el('span', 'hand', f.name)); d.append(el('small', '', `${anz(fotos.length, 'Foto', 'Fotos')}, ${toene.length ? `Ton ${Math.floor(sek / 60)}:${String(Math.round(sek % 60)).padStart(2, '0')}` : 'ohne Ton'}${daMac(f) ? ', auf dem Mac' : ''}`)); if (f.klaeren) d.append(el('span', 'marke', 'Noch klären'));
      k.append(i, d); k.onclick = () => { fund = f; zeigFund(); }; karten.push(wischbar(k, async () => { await S.fundWeg(f.id); await geaendert(false); $('#senden').disabled = !(await S.alle('funde', 'besuch', besuch.id)).length; return true; }));
    }
    $('#fundListe').replaceChildren(...karten); $('#senden').disabled = !funde.length; $('#dabei').value = besuch.dabei || ''; $('#frageNeu').value = ''; zeigFragen();
  }
  /* Fragen je Familie: auf der Familienseite und während der Aufnahme */
  const fragen = () => besuch.fragen || (besuch.fragen = []);
  const infoNeu = async () => { besuch.infoZeit = besuch.geaendert = Date.now(); await S.put('besuche', besuch); };
  const offenText = () => { const n = fragen().filter(x => !x.erledigt).length; $('#fragenAuf').textContent = n ? `Fragen: ${n} offen` : 'Fragen'; };
  const haken = x => { const k = el('button', 'knopf leise haken', (x.erledigt ? '☑ ' : '☐ ') + x.text); k.setAttribute('aria-pressed', !!x.erledigt); k.onclick = async () => { x.erledigt = !x.erledigt; k.setAttribute('aria-pressed', x.erledigt); k.textContent = (x.erledigt ? '☑ ' : '☐ ') + x.text; offenText(); await infoNeu(); }; return k; };
  function zeigFragen() {
    $('#fragenListe').replaceChildren(...fragen().map(x => { const z = el('div', 'zeile'), w = el('button', 'knopf leise weg', 'Löschen'); w.onclick = async () => { if (!await frage('Diese Frage löschen?')) return; besuch.fragen = fragen().filter(y => y !== x); await infoNeu(); zeigFragen(); }; z.append(haken(x), w); return z; }));
  }
  const frageDazu = async () => { const t = $('#frageNeu').value.trim().slice(0, 160); if (!t) return; $('#frageNeu').value = ''; fragen().push({ id: S.id(), text: t, erledigt: false }); await infoNeu(); zeigFragen(); };
  an('#frageDazu', frageDazu); $('#frageNeu').onkeydown = e => { if (e.key === 'Enter') frageDazu(); };
  $('#dabei').onchange = async () => { besuch.dabei = $('#dabei').value.trim().slice(0, 200); await infoNeu(); };
  an('#fragenAuf', () => { $('#fragenBlatt').replaceChildren(...(fragen().length ? fragen().map(haken) : [el('p', '', 'Noch keine Fragen. Du schreibst sie auf der Seite der Familie dazu.')])); $('#fragen').showModal(); });
  an('#fragenZu', () => $('#fragen').close());

  /* Merken hält nur den Zeitpunkt fest; der Mac findet damit die Stelle im Ton. */
  const zeigMerken = () => { const n = (fund.marken || []).length; $('#merken').textContent = n ? `Gemerkt: ${n}` : 'Merken'; };
  an('#merken', async () => { if (!FK.tonLaeuft()) { FK.melde('Der Ton läuft gerade nicht, es gibt nichts zu merken.'); return; } (fund.marken || (fund.marken = [])).push(Date.now()); zeigMerken(); try { await geaendert(); } catch { FK.melde('Nicht gespeichert. Ist der Speicher voll?'); } });

  /* Personen auf Fotos: Stelle als Anteil von Breite und Höhe, das Foto bleibt unverändert. */
  let personenFoto, personenUrl, personenDanach;
  const personSichern = async () => { try { await S.put('fotos', personenFoto); await geaendert(); } catch { FK.melde('Nicht gespeichert. Ist der Speicher voll?'); } };
  function zeigPersonen() {
    const l = personenFoto.personen || [];
    for (const m of document.querySelectorAll('.marker')) m.remove();
    l.forEach((p, i) => { const m = el('span', 'marker', i + 1); m.style.left = p.x * 100 + '%'; m.style.top = p.y * 100 + '%'; $('#personenFlaeche').append(m); });
    $('#personenListe').replaceChildren(...l.map((p, i) => { const z = el('div', 'zeile'), n = el('input'), w = el('button', 'knopf leise weg', 'Löschen'); n.type = 'text'; n.maxLength = 80; n.value = p.name; n.placeholder = 'Name'; n.setAttribute('aria-label', `Wer ist Nummer ${i + 1}?`);
      n.oninput = () => { p.name = n.value.trim(); personSichern(); }; w.onclick = async () => { if (!await frage(`Person ${i + 1} löschen?`)) return; l.splice(i, 1); await personSichern(); zeigPersonen(); }; z.append(el('span', 'zahl', i + 1), n, w); return z; }));
  }
  const oeffnePersonen = (f, danach) => { personenFoto = f; personenDanach = danach; personenUrl = URL.createObjectURL(f.blob); $('#personenBild').src = personenUrl; zeigPersonen(); $('#personen').showModal(); };
  $('#personen').onclose = () => { URL.revokeObjectURL(personenUrl); if (personenDanach) personenDanach(); };
  $('#personenBild').onclick = async e => { const r = e.target.getBoundingClientRect(), teil = v => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 1000; (personenFoto.personen || (personenFoto.personen = [])).push({ x: teil((e.clientX - r.left) / r.width), y: teil((e.clientY - r.top) / r.height), name: '', zeit: Date.now() }); zeigPersonen(); await personSichern(); };
  an('#personenZu', () => $('#personen').close());
  an('#lupePersonen', () => { $('#lupe').close(); oeffnePersonen(letztes); });

  async function zeigFund() {
    seite('fund'); $('#fundTitel').textContent = 'Nr. ' + fund.nr; $('#fundName').value = fund.name || ''; $('#klaeren').setAttribute('aria-pressed', !!fund.klaeren); zeigArt();
    const fotos = (await S.alle('fotos', 'fund', fund.id)).sort(nachZeit), weg = { foto: 'in der App', iphone: 'iPhone-Kamera', videobild: 'nur Videobild' };
    $('#fundFotos').replaceChildren(...fotos.map((f, i) => { const g = el('figure'), a = el('span', 'abzug'), b = el('img'), x = el('button', 'knopf leise weg', 'Löschen'), r = el('button', 'knopf leise'); FK.zeigSeite(r, f.rueckseite); a.append(b); vorschau(b, f.blob);
      r.onclick = async () => { f.rueckseite = !f.rueckseite; await S.put('fotos', f); await geaendert(); FK.zeigSeite(r, f.rueckseite); }; b.alt = 'Foto ' + (i + 1);
      x.onclick = async () => { if (await frage(`Foto ${i + 1} löschen?`)) { await S.del('fotos', f.id); await geaendert(); zeigFund(); } };
      const p = el('button', 'knopf leise personenAuf', f.personen && f.personen.length ? `Personen: ${f.personen.length}` : 'Personen'); p.onclick = () => oeffnePersonen(f, () => { if (!$('#fund').hidden) zeigFund(); });
      g.append(a, el('figcaption', '', weg[f.weg]), p, r, x); return g; }));
    $('#fundTon').replaceChildren(...(await S.aufnahmen(fund.id)).map(t => { const a = el('audio'); a.controls = true; a.preload = 'metadata'; a.src = url(t.blob); return a; }));
  }
  FK.zaehle = async () => { $('#zahlFotos').textContent = anz((await S.alle('fotos', 'fund', fund.id)).length, 'Foto', 'Fotos') + ' in diesem Eintrag'; };

  /* Kleines Bild neben dem Auslöser, antippen zeigt es groß */
  let letztes, letzteUrl;
  FK.zeigLetztes = f => { letztes = f; if (letzteUrl) URL.revokeObjectURL(letzteUrl); letzteUrl = f ? URL.createObjectURL(f.blob) : ''; $('#letztes').hidden = !f; if (f) $('#letztes img').src = letzteUrl; };
  const letztesLaden = async () => FK.zeigLetztes((await S.alle('fotos', 'fund', fund.id)).sort(nachZeit).pop());
  async function nimmAuf(kamera, neu, mitTon = true) {
    if (neu) { const nr = Math.max(besuch.letzteNr || 0, 0) + 1; fund = { id: S.id(), besuch: besuch.id, nr, zeit: Date.now(), name: '', klaeren: false }; besuch.letzteNr = nr; await S.put('funde', fund); }
    await geaendert(); seite('aufnahme'); $('#aufTitel').textContent = 'Nr. ' + fund.nr; $('#zahlFotos').textContent = ''; zeigArt(); zeigMerken(); offenText(); $('#merken').hidden = !mitTon; if (kamera) { await FK.zaehle(); await letztesLaden(); }
    try { await FK.beginne(fund, kamera, mitTon); }
    catch (e) { await raeumLeerenFund(); await zeigBesuch(); FK.melde(e.name === 'NotAllowedError' ? 'Kamera oder Mikrofon ist nicht erlaubt. App schließen, neu öffnen und „Erlauben“ antippen.' : 'Kamera oder Mikrofon startet nicht: ' + (e.message || e.name)); }
  }
  async function raeumLeerenFund() { if (!(await S.alle('fotos', 'fund', fund.id)).length && !(await S.alle('ton', 'fund', fund.id)).length) { if (besuch.letzteNr === fund.nr) { besuch.letzteNr--; await S.put('besuche', besuch); } await S.fundWeg(fund.id); } }

  an('#neuerBesuch', () => { seite('anlegen'); $('#besuchDabei').value = ''; $('#besuchName').value = ''; $('#besuchName').focus(); });
  an('#anlegenZurueck', zeigStart); an('#besuchZurueck', zeigStart); an('#fundZurueck', async () => { await nameSichern(); await zeigBesuch(); }); an('#sendenZurueck', () => { FK.fertigePakete = null; return zeigBesuch(); });
  an('#besuchAnlegen', async () => { const zeit = Date.now(); besuch = { id: S.id(), name: $('#besuchName').value.trim().slice(0, 80) || 'Familie', dabei: $('#besuchDabei').value.trim().slice(0, 200), fragen: [], zeit, geaendert: zeit }; await S.put('besuche', besuch); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); await zeigBesuch(); });
  const waehle = (id, ...art) => an(id, () => { $('#wahl').close(); return nimmAuf(...art); });
  an('#neuerEintrag', () => $('#wahl').showModal()); an('#wahlZu', () => $('#wahl').close());
  waehle('#nurFotos', true, true, false); waehle('#neuerFund', true, true); waehle('#nurErzaehlen', false, true);
  an('#einstellungenAuf', () => { seite('einstellungen'); zeigMikro(); }); an('#einstellungenZu', zeigStart); an('#ergaenzen', async () => { await nameSichern(); await nimmAuf(true, false); }); an('#ergaenzenFotos', async () => { await nameSichern(); await nimmAuf(true, false, false); });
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
  an('#fundLoeschen', async () => { if (await frage(`Eintrag ${fund.nr} mit allen Fotos und dem Ton löschen?\nDas lässt sich nicht rückgängig machen.`)) { await S.fundWeg(fund.id); await geaendert(false); await zeigBesuch(); } });
  const loeschFrage = async b => { const n = (await S.alle('funde', 'besuch', b.id)).length, o = await offene(b); return frage((n && !o ? 'Liegen alle Pakete sicher auf dem Mac?' : o < n ? `Achtung: ${o === 1 ? 'Ein Eintrag ist' : o + ' Einträge sind'} noch nicht auf dem Mac bestätigt.` : 'Achtung: Diese Familie ist noch nicht auf dem Mac bestätigt.') + `\n„${b.name}“ mit allen Einträgen löschen? Das lässt sich nicht rückgängig machen.`); };
  an('#besuchLoeschen', async () => { if (await loeschFrage(besuch)) { await S.besuchWeg(besuch.id); await zeigStart(); } });
  /* Übergeben wird über das Teilen-Fenster: AirDrop oder „In Dateien sichern“ (iCloud Drive). Vermerkt wird hier nichts. */
  const uebergib = async dateien => {
    try {
      if (navigator.canShare && navigator.canShare({ files: dateien })) await navigator.share({ files: dateien });
      else for (const d of dateien) { const a = el('a'); a.href = url(d); a.download = d.name; a.click(); }
    } catch (e) { if (e.name !== 'AbortError') FK.melde('Senden hat nicht geklappt. Bitte noch einmal: ' + (e.message || e.name)); return false; }
    return true;
  };
  async function zeigVersand(alles) {
    seite('versand'); $('#allesNochmal').hidden = true; $('#wege').hidden = true; $('#packStand').textContent = 'Wird gepackt …'; FK.fertigePakete = null; const stand = Date.now(), nurOffen = new Set((await offeneFunde(besuch)).map(f => f.id));
    const p = await FK.packe(besuch, FK.GRENZE, (i, n) => { $('#packStand').textContent = n > 1 ? `Paket ${i} von ${n} wird gepackt …` : 'Wird gepackt …'; }, alles ? undefined : f => nurOffen.has(f.id));
    /* iCloud braucht keine kleinen Pakete: dort liegt der Besuch als eine Datei. Vorab gepackt, weil das Teilen-Fenster sofort nach dem Antippen aufgehen muss. */
    const nur = new Set(p.flatMap(d => d.funde.map(f => f.id))), ganz = p.length > 1 ? await FK.packe(besuch, FK.GRENZE_ICLOUD, () => {}, f => nur.has(f.id)) : p;
    const mb = d => (d.reduce((s, x) => s + x.size, 0) / 1e6).toFixed(1).replace('.', ',') + ' MB';
    const sende = (klasse, text, dateien) => { const k = el('button', 'knopf gross ' + klasse, `${text} (${mb(dateien)})`); let frei = true; k.onclick = async () => { if (!frei) return; frei = false; try { await uebergib(dateien); } finally { frei = true; } }; return k; };
    const haken = [], frisch = async () => { const da = new Set((await S.alle('funde', 'besuch', besuch.id)).filter(daMac).map(f => f.id)); for (const [h, ids] of haken) h.setAttribute('aria-pressed', ids.every(i => da.has(i))); };
    const bestaetige = (klasse, text, dateien) => { const h = el('button', 'knopf leise ' + klasse, text), ids = dateien.flatMap(d => d.funde.map(f => f.id)); haken.push([h, ids]);
      h.onclick = async () => { const ja = h.getAttribute('aria-pressed') !== 'true'; try { for (const id of ids) { const f = await S.get('funde', id); if (f) { f.angekommen = ja ? stand : 0; await S.put('funde', f); } } } catch (e) { FK.melde('Nicht vermerkt: ' + (e.message || e)); } await frisch(); }; return h; };
    const block = (...x) => { const b = el('div', 'paketBlock'); b.append(...x); return b; }, reihe = [];
    if (p.length) { const k = sende('gruen', 'In iCloud speichern', ganz); k.id = 'inICloud'; const x = [k]; if (p.length > 1) { const h = bestaetige('', 'Alles auf dem Mac angekommen', p); h.id = 'allesDa'; x.push(h); } reihe.push(block(...x), el('p', 'oder', p.length > 1 ? 'Oder mit AirDrop, ein Paket nach dem anderen:' : 'Oder mit AirDrop:')); }
    for (const d of p) { const a = d.funde[0].nr, e = d.funde[d.funde.length - 1].nr; reihe.push(block(sende('paket', `Eintrag ${a}${e > a ? ' bis ' + e : ''} senden`, [d]), bestaetige('angekommen', 'Auf dem Mac angekommen', [d]))); }
    await frisch(); $('#packStand').textContent = p.length ? 'Fertig gepackt.' : 'Alles ist auf dem Mac.';
    $('#paketListe').replaceChildren(...reihe); $('#wege').hidden = !p.length; $('#allesNochmal').hidden = alles || !(await S.alle('funde', 'besuch', besuch.id)).some(daMac); FK.fertigePakete = p;
  }
  an('#senden', () => zeigVersand(false)); an('#allesNochmal', () => zeigVersand(true));

  $('#fassung').textContent = FK.FASSUNG; $('#hinweisInstall').hidden = navigator.standalone !== false;
  if ('serviceWorker' in navigator && !/^\/test/.test(location.pathname)) {
    /* Steuert der Service Worker die Seite schon, liegt alles im Zwischenspeicher, auch ohne Netz. */
    const bereit = () => { $('#offline').textContent = 'Bereit für offline.'; }, da = !!navigator.serviceWorker.controller; if (da) bereit();
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(bereit).catch(() => { if (!da) $('#offline').textContent = 'Offline noch nicht bereit. Einmal mit Internet öffnen.'; });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (da) $('#offline').textContent = 'Neue Fassung geladen. Schließ die App einmal und öffne sie neu.'; });
  }
  zeigStart().catch(e => FK.melde('Der Speicher lässt sich nicht öffnen: ' + e.message));
})();
