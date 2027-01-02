'use strict';
FK.FASSUNG = '1.1';
(() => {
  const $ = s => document.querySelector(s), S = FK.S; let besuch, fund, meldeUhr, adressen = [];
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const url = b => { const u = URL.createObjectURL(b); adressen.push(u); return u; };
  const seite = id => { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== id; adressen.forEach(u => URL.revokeObjectURL(u)); adressen = []; for (const l of ['#fundListe', '#fundFotos', '#fundTon', '#paketListe', '#fragenListe', '#fragenBlatt', '#gehoertListe', '#gehoertTipps', '#karte']) $(l).replaceChildren(); scrollTo(0, 0); };
  const tag = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  const anz = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const nachZeit = (a, b) => a.zeit - b.zeit;
  const vorschau = (img, foto) => { img.alt = ''; FK.anzeigeUrl(foto, 600).then(u => { adressen.push(u); img.src = u; }); };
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
  /* Objektiv: gemerkt wird der Name, die Liste entsteht beim Öffnen der Kamera. */
  const zeigObjektiv = () => { $('#objektiv').textContent = 'Objektiv: ' + (FK.objektivName() || 'automatisch'); };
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
      const n = (await S.alle('funde', 'besuch', b.id)).length, k = el('button', 'besuchKarte'), d = el('div'), o = await offene(b), g = n && !o; if (o) offen++; d.append(el('span', 'hand', b.name), el('small', '', n ? `${tag(b.zeit)}, ${anz(n, 'Eintrag', 'Einträge')}` : b.vorbereitet ? 'vorbereitet, noch leer' : 'noch leer')); k.append(d); if (n) k.append(el('span', 'stempel' + (g ? ' ja' : ''), g ? 'auf dem Mac' : o < n ? 'zum Teil' : 'nur hier')); k.onclick = () => { besuch = b; zeigBesuch(); }; l.append(wischbar(k, async () => { if (await offene(b) && !await loeschFrage(b)) return false; await S.besuchWeg(b.id); await zeigStart(); return true; }));
    }
    $('#erinnerung').hidden = !offen; $('#erinnerung').textContent = offen === 1 ? 'Eine Familie ist noch nicht sicher auf dem Mac. Bitte bald senden.' : `${offen} Familien sind noch nicht sicher auf dem Mac. Bitte bald senden.`;
  }
  async function zeigBesuch() {
    seite('besuch'); $('#besuchTitel').textContent = besuch.name; const funde = (await S.alle('funde', 'besuch', besuch.id)).sort((a, b) => b.nr - a.nr), karten = [];
    for (const f of funde) {
      const fotos = (await S.alle('fotos', 'fund', f.id)).sort(nachZeit), toene = await S.aufnahmen(f.id), sek = toene.reduce((s, t) => s + (t.ende - t.start) / 1000, 0), k = el('button', 'fund'), d = el('div'); let i;
      if (fotos.length) { i = el('span', 'abzug'); const b = el('img'); vorschau(b, fotos[0]); i.append(b); } else i = el('span', 'leer', 'Ton');
      d.append(el('span', 'nr', `Nr. ${f.nr}${f.art ? ', ' + f.art : ''}`)); if (f.name) d.append(el('span', 'hand', f.name)); d.append(el('small', '', `${anz(fotos.length, 'Foto', 'Fotos')}, ${toene.length ? `Ton ${Math.floor(sek / 60)}:${String(Math.round(sek % 60)).padStart(2, '0')}` : 'ohne Ton'}${daMac(f) ? ', auf dem Mac' : ''}`)); if (f.klaeren) d.append(el('span', 'marke', 'Noch klären'));
      k.append(i, d); k.onclick = () => { fund = f; zeigFund(); }; karten.push(wischbar(k, async () => { await S.fundWeg(f.id); await geaendert(false); return true; }));
    }
    $('#fundListe').replaceChildren(...karten); alleFragen = false; zeigFragen();
  }
  let alleFragen = false;
  /* Fragen je Familie: auf der Familienseite und während der Aufnahme */
  const fragen = () => besuch.fragen || (besuch.fragen = []);
  const infoNeu = async () => { besuch.infoZeit = besuch.geaendert = Date.now(); await S.put('besuche', besuch); };
  const offenText = () => { const n = fragen().filter(x => !x.erledigt).length; $('#fragenAuf').textContent = `Fragen: ${n} offen`; $('#fragenAuf').hidden = !n; };
  const haken = x => { const k = el('button', 'knopf leise haken', (x.erledigt ? '☑ ' : '☐ ') + x.text); k.setAttribute('aria-pressed', !!x.erledigt); k.onclick = async () => { x.erledigt = !x.erledigt; k.setAttribute('aria-pressed', x.erledigt); k.textContent = (x.erledigt ? '☑ ' : '☐ ') + x.text; offenText(); await infoNeu(); }; return k; };
  /* Dieselbe Frage als Karte auf der Familienseite, sieht aus wie ein Eintrag */
  const frageKarte = x => {
    const k = el('button', 'fund haken'), d = el('div'), b = el('span', 'kasten'), s = el('small'), male = () => { b.textContent = x.erledigt ? '☑' : '☐'; s.textContent = x.erledigt ? 'Frage, beantwortet' : 'Frage, noch offen'; k.setAttribute('aria-pressed', !!x.erledigt); };
    d.append(el('span', '', x.text), s); k.append(b, d); male(); k.onclick = async () => { x.erledigt = !x.erledigt; male(); await infoNeu(); };
    return wischbar(k, async () => { besuch.fragen = fragen().filter(y => y !== x); await infoNeu(); zeigFragen(); return true; });
  };
  function zeigFragen() {
    /* Viele Fragen schöben „Neuer Eintrag“ weit nach unten. */
    const kurz = !alleFragen && fragen().length > 3; $('#alleFragen').hidden = !kurz; $('#alleFragen').textContent = `Alle ${fragen().length} Fragen zeigen`;
    $('#fragenListe').replaceChildren(...(kurz ? fragen().filter(x => !x.erledigt).slice(0, 3) : fragen()).map(frageKarte));
  }
  /* Stammbaum: nur in den Einstellungen. Einlesen legt die Familien an, die es noch nicht gibt. */
  const zeigBaum = async () => { const b = await S.get('ablage', 'baum'); $('#baumLaden').hidden = !!b; $('#baumDa').hidden = !b; if (b) $('#baumDa').textContent = `Stammbaum: ${anz(b.familien.length, 'Familie', 'Familien')}, ${anz(b.personen.length, 'Person', 'Personen')}`; };
  $('#baumDatei').onchange = async e => {
    const d = e.target.files[0]; if (!d) return;
    try { const b = await FK.liesBaum(d), da = new Set((await S.alle('besuche')).map(x => x.baumId)), jetzt = Date.now();
      try { await S.put('ablage', { id: 'baum', ...b }); for (const [i, f] of b.familien.entries()) if (!da.has(f.id)) await S.put('besuche', { id: S.id(), baumId: f.id, vorbereitet: true, name: f.name, dabei: '', fragen: f.fragen.map(t => ({ id: S.id(), text: t, erledigt: false })), zeit: jetzt - i, geaendert: jetzt }); }
      catch { throw Error('Stammbaum nicht ganz gespeichert. Ist der Speicher voll?'); }
      FK.dauerhaft(); await zeigStart();
    } catch (x) { FK.melde(x.message); } finally { e.target.value = ''; }
  };
  an('#baumDa', async () => { if (!await frage('Den Stammbaum entfernen?\nFamilien, Einträge und Fragen bleiben.')) return; await S.del('ablage', 'baum'); await zeigBaum(); });
  const frageDazu = async () => { const t = $('#frageNeu').value.replace(/\s+/g, ' ').trim().slice(0, 160); if (!t) { $('#frageNeu').focus(); return; } $('#frageBlatt').close(); fragen().push({ id: S.id(), text: t, erledigt: false }); alleFragen = true; await infoNeu(); zeigFragen(); };
  an('#alleFragen', () => { alleFragen = true; zeigFragen(); });
  an('#frageDazu', frageDazu); an('#frageZu', () => $('#frageBlatt').close()); an('#neueFrage', () => { $('#wahl').close(); $('#frageNeu').value = ''; $('#frageBlatt').showModal(); });
  $('#dabei').onchange = async () => { besuch.dabei = $('#dabei').value.trim().slice(0, 200); await infoNeu(); };
  an('#fragenAuf', () => { $('#fragenBlatt').replaceChildren(...(fragen().length ? fragen().map(haken) : [el('p', '', 'Noch keine Fragen.')])); $('#fragen').showModal(); });
  an('#fragenZu', () => $('#fragen').close());

  /* Merken hält nur den Zeitpunkt fest; der Mac findet damit die Stelle im Ton. */
  const zeigMerken = () => { const n = (fund.marken || []).length; $('#merken').textContent = n ? `Gemerkt: ${n}` : 'Merken'; };
  an('#merken', async () => { if (!FK.tonLaeuft()) { FK.melde('Der Ton läuft gerade nicht, es gibt nichts zu merken.'); return; } (fund.marken || (fund.marken = [])).push(Date.now()); zeigMerken(); try { await geaendert(); } catch { FK.melde('Nicht gespeichert. Ist der Speicher voll?'); } });

  /* Gemerkte Stellen anhören. Es beginnt kurz davor: Den Stern tippt man erst an, wenn etwas schon gesagt ist. */
  let toene = [], spieler = [], anKnopf = null;
  const knopfAus = () => { if (anKnopf) anKnopf.setAttribute('aria-pressed', false); anKnopf = null; };
  const hoerKnopf = (text, z, vor) => {
    const { k, sekunde } = FK.imTon(z, toene); if (k < 0) return null; const b = el('button', 'knopf leise hoeren', `${text} ${Math.floor(sekunde / 60)}:${String(Math.floor(sekunde % 60)).padStart(2, '0')}`); b.setAttribute('aria-pressed', false); b.dataset.k = k;
    b.onclick = () => { const a = spieler[k], war = anKnopf === b; if (!a) return; if (war) { a.pause(); return; } spieler.forEach(x => { if (x !== a) x.pause(); }); knopfAus(); anKnopf = b; b.setAttribute('aria-pressed', true);
      const hin = () => { a.currentTime = Math.max(0, sekunde - vor); }; if (a.readyState) hin(); else a.addEventListener('loadedmetadata', hin, { once: true }); a.play().catch(() => { knopfAus(); FK.melde('Der Ton lässt sich nicht abspielen.'); }); }; return b;
  };
  /* Namen für die Vorschläge, die neuesten zuerst. Danach kommt der Stammbaum. */
  const bekannteNamen = async () => {
    const alle = [], bekannte = []; for (const f of await S.alle('funde', 'besuch', besuch.id)) { alle.push(...await S.alle('fotos', 'fund', f.id)); if (f.gehoert) alle.push({ zeit: f.zeit, personen: f.gehoert }); }
    for (const f of alle.sort((a, b) => b.zeit - a.zeit)) for (const p of f.personen || []) if (p.art !== 'sache') bekannte.push(...p.meinungen || [p]);
    return FK.namensListe(bekannte, FK.baumFuer(await S.get('ablage', 'baum'), besuch.baumId) || besuch.baum /* aus Fassung 1.0 */);
  };
  /* „Gehört zu“: Personen zum ganzen Eintrag, etwa bei Briefen und Gegenständen */
  let namensliste = [];
  const zuPerson = async p => { const s = FK.schluessel(p); fund.gehoert = fund.gehoert || []; if (!fund.gehoert.some(x => FK.schluessel(x).some(y => s.includes(y)))) fund.gehoert.push({ name: p.name, geboren: p.geboren || '', ...(p.stamm ? { stamm: p.stamm } : {}) }); $('#gehoert').value = ''; zeigGehoert(); await geaendert(); };
  const freiText = () => $('#gehoert').value.trim().slice(0, 80);
  function zeigTipps() {
    const t = freiText(), da = new Set((fund.gehoert || []).flatMap(FK.schluessel)), frei = el('button', 'knopf leise name', `„${t}“ übernehmen`); frei.onclick = () => zuPerson({ name: t });
    $('#gehoertTipps').replaceChildren(...(t ? [...FK.sucheNamen(namensliste, t).filter(p => !FK.schluessel(p).some(s => da.has(s))).slice(0, 5).map(p => FK.namensKnopf(p, () => zuPerson(p))), frei] : []));
  }
  function zeigGehoert() {
    $('#gehoertListe').replaceChildren(...(fund.gehoert || []).map(p => { const k = FK.namensKnopf(p, async () => { fund.gehoert = fund.gehoert.filter(x => x !== p); zeigGehoert(); await geaendert(); }); k.classList.add('gewaehlt'); k.append(el('span', 'x', '×')); k.setAttribute('aria-label', `${p.name} entfernen`); return k; })); zeigTipps();
  }
  $('#gehoert').oninput = zeigTipps;
  async function zeigFund() {
    seite('fund'); $('#fundTitel').textContent = 'Nr. ' + fund.nr; $('#fundName').value = fund.name || ''; $('#klaeren').setAttribute('aria-pressed', !!fund.klaeren); $('#gehoert').value = ''; zeigGehoert(); bekannteNamen().then(l => { namensliste = l; zeigTipps(); }).catch(() => {});
    const fotos = (await S.alle('fotos', 'fund', fund.id)).sort(nachZeit), weg = { foto: 'in der App', iphone: 'iPhone-Kamera', videobild: 'nur Videobild' };
    $('#fundFotos').replaceChildren(...fotos.map((f, i) => { const g = el('figure'), plus = el('button', 'plus', '+'), k = el('button', 'abzug foto'), b = el('img'), n = (f.personen || []).length; vorschau(b, f); b.alt = 'Foto ' + (i + 1); k.append(b); k.setAttribute('aria-label', `Foto ${i + 1} groß ansehen`);
      const auf = setzen => FK.ansicht(f, { setzen, ...ansichtWahl(false, async () => { await S.fotoWeg(f.id); await geaendert(); }, () => { if (!$('#fund').hidden) zeigFund(); }) }); k.onclick = () => auf(false); plus.onclick = () => auf(true); plus.setAttribute('aria-label', `Auf Foto ${i + 1} etwas markieren`);
      g.append(k, plus, el('figcaption', '', [f.rueckseite ? 'Rückseite' : '', n ? anz(n, 'Markierung', 'Markierungen') : '', weg[f.weg]].filter(Boolean).join(', '))); return g; }));
    toene = await S.aufnahmen(fund.id); knopfAus(); spieler = toene.map(t => { const a = el('audio'); a.controls = true; a.preload = 'metadata'; a.src = url(t.blob); a.onpause = () => { if (anKnopf && spieler[+anKnopf.dataset.k] === a) knopfAus(); }; return a; });
    const stellen = [...(fund.marken || []).map(z => hoerKnopf('★', z, 5)), ...fotos.flatMap(f => (f.personen || []).map((p, i) => { const z = (p.zeiten || []).find(y => FK.imTon(y, toene).k >= 0), n = ((p.meinungen || [p])[0].name || '').trim(); return z ? hoerKnopf(n || `Markierung ${i + 1}`, z, 2) : null; }))].filter(Boolean);
    $('#fundTon').replaceChildren(...spieler.flatMap((a, i) => { const s = stellen.filter(b => +b.dataset.k === i), r = el('div', 'reihe'); r.append(...s); return s.length ? [a, r] : [a]; }));
  }
  FK.zaehle = async () => { $('#zahlFotos').textContent = anz(await S.zahl('fotos', 'fund', fund.id), 'Foto', 'Fotos') + ' in diesem Eintrag'; };

  /* Kleines Bild neben dem Auslöser, antippen zeigt es groß */
  let letztes, letzteUrl;
  const zeigKlein = u => { if (letzteUrl) URL.revokeObjectURL(letzteUrl); letzteUrl = u; $('#letztes').hidden = !u; if (u) $('#letztes img').src = u; };
  FK.zeigVorab = b => { $('#letztes').classList.add('wartet'); zeigKlein(URL.createObjectURL(b)); };
  FK.keinFoto = () => letztesLaden();
  FK.zeigLetztes = async f => { letztes = f; $('#letztes').classList.remove('wartet'); const u = f ? await FK.anzeigeUrl(f, 300) : ''; if (letztes !== f) { if (u) URL.revokeObjectURL(u); return; } zeigKlein(u); };
  const ansichtWahl = (aufnahme, loeschen, zu) => ({ dabei: besuch.dabei, aufnahme, namen: bekannteNamen, hoeren: aufnahme ? null : zeiten => zeiten.map(z => hoerKnopf('Anhören ab', z, 2)).filter(Boolean), geaendert, frage, loeschen, zu });
  const letztesLaden = async () => FK.zeigLetztes((await S.alle('fotos', 'fund', fund.id)).sort(nachZeit).pop());
  async function nimmAuf(kamera, neu, mitTon = true) {
    if (neu) { if (besuch.vorbereitet) { delete besuch.vorbereitet; besuch.zeit = Date.now(); } const nr = Math.max(besuch.letzteNr || 0, 0) + 1; fund = { id: S.id(), besuch: besuch.id, nr, zeit: Date.now(), name: '', klaeren: false }; besuch.letzteNr = nr; await S.put('funde', fund); }
    await geaendert(); seite('aufnahme'); $('#aufTitel').textContent = 'Nr. ' + fund.nr; $('#zahlFotos').textContent = ''; zeigMerken(); offenText(); $('#merken').hidden = !mitTon; if (kamera) { await FK.zaehle(); await letztesLaden(); }
    try { await FK.beginne(fund, kamera, mitTon); }
    catch (e) { await raeumLeerenFund(); await zeigBesuch(); FK.melde(e.name === 'NotAllowedError' ? 'Kamera oder Mikrofon ist nicht erlaubt. App schließen, neu öffnen und „Erlauben“ antippen.' : 'Kamera oder Mikrofon startet nicht: ' + (e.message || e.name)); }
  }
  async function raeumLeerenFund() { if (!await S.zahl('fotos', 'fund', fund.id) && !await S.zahl('ton', 'fund', fund.id)) { if (besuch.letzteNr === fund.nr) { besuch.letzteNr--; await S.put('besuche', besuch); } await S.fundWeg(fund.id); } }

  an('#neuerBesuch', () => { seite('anlegen'); $('#besuchDabei').value = ''; $('#besuchName').value = ''; $('#besuchName').focus(); });
  an('#anlegenZurueck', zeigStart); an('#besuchZurueck', zeigStart); an('#fundZurueck', async () => { await nameSichern(); await zeigBesuch(); }); an('#sendenZurueck', () => { FK.fertigePakete = null; return zeigBesuch(); });
  an('#besuchAnlegen', async () => { const zeit = Date.now(); besuch = { id: S.id(), name: $('#besuchName').value.trim().slice(0, 80) || 'Familie', dabei: $('#besuchDabei').value.trim().slice(0, 200), fragen: [], zeit, geaendert: zeit }; await S.put('besuche', besuch); FK.dauerhaft(); await zeigBesuch(); });
  /* Dieselbe Auswahl für „Neuer Eintrag“ und „Ergänzen“ */
  let neuerEintrag = true;
  const zeigWahl = neu => { neuerEintrag = neu; $('#neueFrage').hidden = !neu; $('#platz').hidden = true; $('#wahl').showModal(); FK.platzFrei().then(frei => { $('#platz').hidden = frei >= 500e6; $('#platz').textContent = `Wenig Platz auf dem iPhone, noch etwa ${Math.max(0, Math.round(frei / 1e6))} MB. Sende fertige Familien an den Mac und lösche sie danach hier.`; }); };
  const waehle = (id, kamera, mitTon) => an(id, () => { $('#wahl').close(); return nimmAuf(kamera, neuerEintrag, mitTon); });
  an('#neuerEintrag', () => zeigWahl(true)); an('#ergaenzen', async () => { await nameSichern(); zeigWahl(false); }); an('#wahlZu', () => $('#wahl').close());
  waehle('#nurFotos', true, false); waehle('#neuerFund', true, true); waehle('#nurErzaehlen', false, true);
  an('#einstellungenAuf', () => { seite('einstellungen'); $('#probeListe').replaceChildren(); zeigBaum(); zeigMikro(); zeigObjektiv(); }); an('#einstellungenZu', zeigStart);
  an('#fertig', async () => { await FK.beende(); await geaendert(); await raeumLeerenFund(); await zeigBesuch(); });
  an('#ausloeser', async () => { const k = $('#ausloeser'); k.disabled = true; try { await FK.foto(); } finally { k.disabled = false; } });
  an('#objektiv', () => { FK.objektiv(); zeigObjektiv(); }); an('#rueckseite', FK.rueckseite); an('#mikrofon', () => { FK.verstaerkt(!FK.verstaerkt()); zeigMikro(); });
  an('#letztes', async () => { await FK.fotoFertig(); if (letztes && !$('#aufnahme').hidden) FK.ansicht(letztes, ansichtWahl(true, async () => { await S.fotoWeg(letztes.id); await geaendert(); await FK.zaehle(); await letztesLaden(); }, async () => { if ($('#aufnahme').hidden) return; await letztesLaden(); })); });
  /* iPhone-Kamera: Das Feld öffnet sich beim Antippen, der Ton wird davor sauber gespeichert. */
  /* „Schärfer neu aufnehmen“: Das neue Foto kommt dazu, das alte bleibt. */
  $('#besteDatei').onclick = () => { FK.merkeSeite(letztes && letztes.rueckseite); FK.besteQualitaetStart(); };
  $('#besteDatei').onchange = async e => { const d = e.target.files[0]; FK.ansichtZu(); await FK.besteQualitaetEnde(d); e.target.value = ''; };
  $('#besteDatei').addEventListener('cancel', () => FK.besteQualitaetEnde());
  const nameSichern = async () => { if (freiText()) await zuPerson({ name: freiText() }); const n = $('#fundName').value.trim().slice(0, 80); if (n === (fund.name || '')) return; fund.name = n; await S.put('funde', fund); await geaendert(); };
  $('#fundName').onchange = nameSichern;
  an('#klaeren', async () => { fund.klaeren = !fund.klaeren; $('#klaeren').setAttribute('aria-pressed', fund.klaeren); await S.put('funde', fund); await geaendert(); });
  an('#fundLoeschen', async () => { if (await frage(`Eintrag ${fund.nr} mit allen Fotos und dem Ton löschen?\nDas lässt sich nicht rückgängig machen.`)) { await S.fundWeg(fund.id); await geaendert(false); await zeigBesuch(); } });
  const loeschFrage = async b => { const n = (await S.alle('funde', 'besuch', b.id)).length, o = await offene(b); return frage((n && !o ? 'Liegen alle Pakete sicher auf dem Mac?' : o < n ? `Achtung: ${o === 1 ? 'Ein Eintrag ist' : o + ' Einträge sind'} noch nicht auf dem Mac bestätigt.` : 'Achtung: Diese Familie ist noch nicht auf dem Mac bestätigt.') + `\n„${b.name}“ mit allen Einträgen löschen? Das lässt sich nicht rückgängig machen.`); };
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
  an('#senden', () => zeigVersand(false));
  an('#zahnrad', async () => { seite('familie'); $('#familieTitel').textContent = besuch.name; $('#dabei').value = besuch.dabei || ''; $('#senden').disabled = !(await S.zahl('funde', 'besuch', besuch.id)); });
  an('#familieZurueck', zeigBesuch); an('#allesNochmal', () => zeigVersand(true));

  $('#fassung').textContent = FK.FASSUNG; $('#hinweisInstall').hidden = navigator.standalone !== false;
  if ('serviceWorker' in navigator && !/^\/test/.test(location.pathname)) {
    /* Steuert der Service Worker die Seite schon, liegt alles im Zwischenspeicher, auch ohne Netz. */
    const bereit = () => { $('#offline').textContent = 'Bereit für offline.'; }, da = !!navigator.serviceWorker.controller; if (da) bereit();
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(bereit).catch(() => { if (!da) $('#offline').textContent = 'Offline noch nicht bereit. Einmal mit Internet öffnen.'; });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (da) $('#offline').textContent = 'Neue Fassung geladen. Schließ die App einmal und öffne sie neu.'; });
  }
  FK.probeRest(); S.alle('besuche').then(l => { if (l.length) FK.dauerhaft(); }).catch(() => {});
  zeigStart().catch(e => FK.melde('Der Speicher lässt sich nicht öffnen: ' + e.message));
})();
