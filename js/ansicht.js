'use strict';
/* Große Ansicht eines Fotos: zoomen, Personen markieren, drehen, Rückseite, löschen.
   Das Foto selbst bleibt immer unverändert. Gedreht wird nur die Anzeige, Personen werden auf das Original bezogen. */
(() => {
  const $ = s => document.querySelector(s), S = FK.S;
  const el = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text != null) e.textContent = text; return e; };
  const grenze = (v, a, b) => Math.max(a, Math.min(b, v));
  const rund = v => Math.round(grenze(v, 0, 1) * 1000) / 1000;
  /* Stelle im Original <-> Stelle im gedrehten Bild */
  const hin = (p, g) => g === 90 ? { x: 1 - p.y, y: p.x } : g === 180 ? { x: 1 - p.x, y: 1 - p.y } : g === 270 ? { x: p.y, y: 1 - p.x } : { x: p.x, y: p.y };
  const zurueck = (p, g) => hin(p, (360 - g) % 360);

  /* Kleines Vorschaubild, ungedreht. Einmal gemacht, dann gespeichert. Nacheinander, sonst wird der Arbeitsspeicher knapp. */
  const kleine = new WeakMap(); let reihe = Promise.resolve();
  const machKlein = async f => {
    const da = await S.get('klein', f.id); if (da) return da.blob; const u = URL.createObjectURL(f.blob);
    try {
      const i = new Image(); i.src = u; await i.decode(); const m = Math.min(1, 600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * m); c.height = Math.round(i.naturalHeight * m); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); if (!b) return f.blob; await S.kleinDazu({ id: f.id, fund: f.fund, blob: b }).catch(() => {}); return b;
    } finally { URL.revokeObjectURL(u); }
  };
  FK.klein = f => { if (!kleine.has(f)) { const p = reihe.then(() => machKlein(f)).catch(() => f.blob); reihe = p; kleine.set(f, p); } return kleine.get(f); };

  /* Adresse für die Anzeige. Die Seite räumt sie mit URL.revokeObjectURL wieder weg. */
  FK.anzeigeUrl = async (foto, max = 2400) => {
    const g = foto.drehung || 0, roh = URL.createObjectURL(max <= 600 ? await FK.klein(foto) : foto.blob); if (!g) return roh;
    try {
      const i = new Image(); i.src = roh; await i.decode();
      const f = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.round(i.naturalWidth * f), h = Math.round(i.naturalHeight * f), c = document.createElement('canvas');
      c.width = g % 180 ? h : w; c.height = g % 180 ? w : h; const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(g * Math.PI / 180); x.drawImage(i, -w / 2, -h / 2, w, h);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!b) return roh; URL.revokeObjectURL(roh); return URL.createObjectURL(b);
    } catch { return roh; }
  };

  /* Ältere Fassungen kannten nur einen Namen. */
  const meinungen = p => p.meinungen || (p.meinungen = [{ name: p.name || '', sicher: false, geboren: '', wer: '', notiz: '' }]);
  const wie = p => { if (p.art === 'sache') return meinungen(p)[0].name.trim() ? 'sache' : 'unbekannt'; const namen = new Set(meinungen(p).map(m => m.name.trim().toLowerCase()).filter(Boolean)); return !namen.size ? 'unbekannt' : namen.size === 1 && meinungen(p).some(m => m.sicher) ? 'sicher' : 'vermutet'; };

  let foto, wahl, adresse, offen = -1, setzen = false, z = 1, tx = 0, ty = 0, kette = Promise.resolve(), vorgemerkt = null, bekannt = [], mass = [0, 0], bildNr = 0;
  /* Wartet schon ein Speichern, nimmt es die neueste Eingabe mit. Jedes Speichern schreibt das ganze Foto neu. */
  const sichern = () => { const f = foto, w = wahl; if (vorgemerkt === f) return kette; vorgemerkt = f; kette = kette.then(async () => { vorgemerkt = null; await S.put('fotos', f); await w.geaendert(); }).catch(() => FK.melde('Nicht gespeichert. Ist der Speicher voll?')); return kette; };
  const liste = () => foto.personen || (foto.personen = []);

  function stelle() {
    const b = $('#buehne'), f = $('#flaeche'), ux = Math.max(0, (f.offsetWidth * z - b.clientWidth) / 2), uy = Math.max(0, (f.offsetHeight * z - b.clientHeight) / 2);
    tx = grenze(tx, -ux, ux); ty = grenze(ty, -uy, uy); f.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`; f.style.setProperty('--gegen', 1 / z);
  }
  function passe() {
    const i = $('#bildGross'), b = $('#buehne'), [w, h] = mass[0] ? mass : [i.naturalWidth, i.naturalHeight]; if (!w) return;
    const f = Math.min(b.clientWidth / w, b.clientHeight / h); $('#flaeche').style.width = w * f + 'px'; $('#flaeche').style.height = h * f + 'px'; stelle();
  }
  function marken() {
    for (const m of document.querySelectorAll('.marker')) m.remove();
    liste().forEach((p, n) => {
      const m = el('div', 'marker'), o = hin(p, foto.drehung || 0), w = wie(p); m.dataset.wie = w; m.dataset.nr = n; m.setAttribute('role', 'button'); m.tabIndex = 0;
      m.setAttribute('aria-label', `Markierung ${n + 1}, ${w}`); m.style.left = o.x * 100 + '%'; m.style.top = o.y * 100 + '%'; if (n === offen) m.classList.add('gewaehlt');
      m.append(el('span', 'ring'), el('span', 'zahl', w === 'unbekannt' ? `${n + 1} ?` : n + 1)); m.onclick = e => { if (!e.pointerType) oeffne(n); }; $('#flaeche').append(m);
    });
  }

  /* Karte zu einer Person: alles freiwillig */
  function feld(titel, id, wert, max, hinweis, f) { const l = el('label', 'kfeld'), i = el('input'); i.type = 'text'; i.id = id; i.value = wert || ''; i.maxLength = max; i.placeholder = hinweis || ''; i.autocomplete = 'off'; i.oninput = () => f(i.value.trim()); l.append(el('span', '', titel), i); return l; }
  function knopf(text, an, f, id) { const k = el('button', 'knopf leise', text); if (id) k.id = id; if (an !== null) k.setAttribute('aria-pressed', an); k.onclick = f; return k; }
  /* Vorschläge: wer in dieser Familie schon markiert ist, aber noch nicht auf diesem Foto. Quelle ist allein wahl.namen(). */
  function vorschlaege(m, x, nimm) {
    const hier = new Set(liste().filter(p => p.art !== 'sache').flatMap(p => meinungen(p).flatMap(FK.schluessel))), passend = FK.sucheNamen(bekannt, m.name).filter(b => !FK.schluessel(b).some(s => hier.has(s))).slice(0, 6), r = el('div', 'reihe vorschlag');
    r.id = 'kVorschlag' + x; r.hidden = !passend.length; r.append(...passend.map(b => FK.namensKnopf(b, () => nimm(b)))); return r;
  }
  /* „Anderes“: Haus, Uniform, Inschrift */
  function sacheBlock(m) { const b = el('div', 'meinung'); b.append(feld('Was ist das?', 'kName', m.name, 80, 'Haus, Uniform', v => { m.name = v; sichern(); marken(); }), feld('Notiz', 'kNotiz', m.notiz, 200, '', v => { m.notiz = v; sichern(); })); return b; }
  function meinungBlock(p, m, n) {
    const x = n ? String(n + 1) : '', b = el('div', 'meinung'), neu = () => { sichern(); marken(); }, tipps = () => vorschlaege(m, x, v => { m.name = v.name; if (v.stamm) m.stamm = v.stamm; else delete m.stamm; /* ein selbst geschriebenes Jahr bleibt */ if (!m.geboren || m.geboren === m.vorgabe) m.geboren = m.vorgabe = v.geboren || ''; neu(); karte(); passe(); }), tippsNeu = () => b.querySelector('.vorschlag').replaceWith(tipps()), stand = el('div', 'reihe');
    if (n) b.append(el('p', 'andere', 'Andere Meinung'));
    const setze = v => { m.sicher = v; s.setAttribute('aria-pressed', v); v2.setAttribute('aria-pressed', !v); neu(); };
    const s = knopf('Sicher', !!m.sicher, () => setze(true), 'kSicher' + x), v2 = knopf('Vermutet', !m.sicher && !!m.name, () => setze(false), 'kVermutet' + x); stand.append(s, v2);
    const imBaum = m.stamm && bekannt.find(y => y.stamm === m.stamm);
    b.append(feld('Name', 'kName' + x, m.name, 80, '', v => { m.name = v; if (m.stamm) { delete m.stamm; const k = b.querySelector('.stamm'); if (k) k.remove(); } v2.setAttribute('aria-pressed', !m.sicher && !!v); neu(); tippsNeu(); }), tipps(), ...(imBaum && imBaum.zusatz ? [el('p', 'klein stamm', imBaum.zusatz)] : []), stand, feld('Geboren', 'kGeboren' + x, m.geboren, 20, 'um 1920', v => { m.geboren = v; sichern(); }));
    const leute = String(wahl.dabei || '').split(/\s*(?:[,;\/&]|\bund\b)\s*/).filter(Boolean);
    if (leute.length) { const r = el('div', 'reihe wer'); r.id = 'kWer' + x; r.append(el('span', '', 'Sagt wer:'), ...leute.map(name => knopf(name, m.wer === name, e => { m.wer = m.wer === name ? '' : name; for (const k of r.querySelectorAll('button')) k.setAttribute('aria-pressed', k.textContent === m.wer); sichern(); }))); b.append(r); }
    b.append(feld('Notiz', 'kNotiz' + x, m.notiz, 200, '', v => { m.notiz = v; sichern(); }));
    return b;
  }
  function karte() {
    const k = $('#karte'), p = liste()[offen]; k.hidden = !p; $('#werkzeuge').hidden = !!p; $('#mehr').hidden = !!p || setzen; if (p || setzen) $('#mehrBlatt').hidden = true; $('#setzen').hidden = !setzen; $('#markieren').hidden = setzen; $('#markenListe').hidden = setzen; if (!p) { k.replaceChildren(); return; }
    const fuss = el('div', 'reihe'), sache = p.art === 'sache', art = el('div', 'reihe'), werde = s => () => { if (s) { p.art = 'sache'; for (const m of meinungen(p)) delete m.stamm; } else delete p.art; sichern(); zeig(); };
    art.append(knopf('Person', !sache, werde(false), 'kPerson'), knopf('Anderes', sache, werde(true), 'kAnderes'));
    fuss.append(knopf('Löschen', null, async () => { if (!await wahl.frage(`Markierung ${offen + 1} löschen?`)) return; liste().splice(offen, 1); offen = -1; await sichern(); zeig(); }, 'kWeg'), knopf('Zurück zum Foto', null, () => { offen = -1; zeig(); }, 'kZu'));
    const stellen = wahl.hoeren ? wahl.hoeren(p.zeiten || []) : [], anhoeren = el('div', 'reihe'); anhoeren.append(...stellen);
    k.replaceChildren(el('h2', '', `Markierung ${offen + 1}`), art, ...(stellen.length ? [anhoeren] : []), ...(sache ? [sacheBlock(meinungen(p)[0])] : [...meinungen(p).map((m, n) => meinungBlock(p, m, n)), knopf('+ Andere Meinung', null, () => { meinungen(p).push({ name: '', sicher: false, geboren: '', wer: '', notiz: '' }); sichern(); karte(); passe(); }, 'kMeinung')]), fuss);
    k.scrollTop = 0;
  }
  function zeigListe() {
    $('#markenListe').replaceChildren(...liste().map((p, n) => {
      const k = el('button', 'knopf leise marke1'), m = meinungen(p), w = wie(p), namen = [...new Set(m.map(x => x.name.trim()).filter(Boolean))].join(' oder '), t = el('span', 'text', namen || 'noch ohne Namen');
      if (w === 'vermutet') t.append(el('small', '', 'vermutet')); k.append(el('span', 'zahl', n + 1), t); k.onclick = () => oeffne(n); return k; }));
  }
  const zeig = () => { marken(); zeigListe(); karte(); passe(); };
  const setzeAn = an => { setzen = an; offen = -1; zeig(); };
  /* Läuft der Ton, wird die Stelle gemerkt: Dann kann man den Namen einfach sagen. */
  const merkeStelle = p => { if (FK.tonLaeuft && FK.tonLaeuft()) { (p.zeiten || (p.zeiten = [])).push(Date.now()); sichern(); } };
  const oeffne = n => { offen = n; merkeStelle(liste()[n]); zeig(); };
  function neuePerson(cx, cy) {
    const r = $('#flaeche').getBoundingClientRect(), x = (cx - r.left) / r.width, y = (cy - r.top) / r.height; if (x < 0 || x > 1 || y < 0 || y > 1) return;
    setzen = false;
    const o = zurueck({ x, y }, foto.drehung || 0), p = { x: rund(o.x), y: rund(o.y), zeiten: [], meinungen: [{ name: '', sicher: false, geboren: '', wer: '', notiz: '' }] };
    liste().push(p); offen = liste().length - 1; merkeStelle(p); sichern(); zeig();
  }

  /* Ein Finger tippt oder schiebt, zwei Finger zoomen. */
  const finger = new Map(); let start = null, paar = null;
  const mitte = () => { const [a, b] = [...finger.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const vomZentrum = m => { const r = $('#buehne').getBoundingClientRect(); return { x: m.x - r.left - r.width / 2, y: m.y - r.top - r.height / 2 }; };
  const b = $('#buehne');
  b.addEventListener('pointerdown', e => {
    finger.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { b.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ }
    if (finger.size === 1) start = { x: e.clientX, y: e.clientY, tx, ty, bewegt: false, marke: e.target.closest ? e.target.closest('.marker') : null };
    else if (finger.size === 2) { const m = mitte(), c = vomZentrum(m); paar = { d: m.d, z, px: (c.x - tx) / z, py: (c.y - ty) / z }; if (start) start.bewegt = true; }
  });
  b.addEventListener('pointermove', e => {
    if (!finger.has(e.pointerId)) return; finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (finger.size >= 2 && paar) { const m = mitte(), c = vomZentrum(m); z = grenze(paar.z * m.d / paar.d, 1, 8); tx = c.x - paar.px * z; ty = c.y - paar.py * z; stelle(); }
    else if (start && !paar) { const dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.hypot(dx, dy) > 10) start.bewegt = true; if (start.bewegt) { tx = start.tx + dx; ty = start.ty + dy; stelle(); } }
  });
  const los = (e, abbruch) => {
    if (!finger.delete(e.pointerId) || finger.size) return;
    const s = start; start = paar = null; if (abbruch || !s || s.bewegt) return; if (setzen) neuePerson(e.clientX, e.clientY); else if (s.marke) oeffne(+s.marke.dataset.nr); else if (offen >= 0) { offen = -1; zeig(); }
  };
  b.addEventListener('pointerup', e => los(e, false)); b.addEventListener('pointercancel', e => los(e, true));

  async function bild() {
    const i = $('#bildGross'), f = foto, nr = ++bildNr;
    /* Erst das kleine Bild, damit man gleich tippen kann, dann das scharfe. */
    for (const max of [600, 2400]) {
      const neu = await FK.anzeigeUrl(f, max); if (nr !== bildNr) { URL.revokeObjectURL(neu); return; }
      const alt = adresse; adresse = neu; if (max === 600) { mass = f.breite ? (f.drehung || 0) % 180 ? [f.hoehe, f.breite] : [f.breite, f.hoehe] : [0, 0]; }
      i.src = neu; passe(); if (max === 600) marken(); try { await i.decode(); } catch { /* Anzeige folgt über onload */ } if (alt) URL.revokeObjectURL(alt); if (nr === bildNr) passe();
    }
  }
  /* w: { setzen (gleich markieren), dabei, aufnahme, namen(), hoeren(zeiten), geaendert(), frage(text), loeschen(), zu() } */
  FK.ansicht = async (f, w) => {
    foto = f; wahl = w; offen = -1; setzen = !!w.setzen; $('#mehrBlatt').hidden = true; z = 1; tx = ty = 0; finger.clear(); start = paar = null; $('#karte').hidden = true; $('#werkzeuge').hidden = false;
    $('#besteKnopf').hidden = !w.aufnahme; $('#ansichtLage').hidden = !w.aufnahme; FK.zeigSeite($('#seiteKnopf'), f.rueckseite); $('#bildGross').removeAttribute('src'); mass = f.breite ? (f.drehung || 0) % 180 ? [f.hoehe, f.breite] : [f.breite, f.hoehe] : [0, 0]; bekannt = [];
    $('#ansicht').showModal(); zeig(); if (w.namen) w.namen().then(l => { if (foto !== f) return; bekannt = l; if (offen >= 0 && !document.activeElement.closest('#karte')) zeig(); }).catch(() => {}); await bild();
  };
  FK.ansichtZu = () => { if ($('#ansicht').open) $('#ansicht').close(); };
  $('#bildGross').onload = passe; addEventListener('resize', () => { if ($('#ansicht').open) passe(); });
  $('#ansicht').onclose = async () => { bildNr++; await kette; if (adresse) URL.revokeObjectURL(adresse); adresse = null; const w = wahl; if (w && w.zu) w.zu(); };
  $('#markieren').onclick = () => setzeAn(true); $('#setzenZu').onclick = () => setzeAn(false); $('#mehr').onclick = () => { $('#mehrBlatt').hidden = !$('#mehrBlatt').hidden; passe(); };
  $('#ansichtZu').onclick = FK.ansichtZu;
  $('#drehen').onclick = async () => { foto.drehung = ((foto.drehung || 0) + 90) % 360; z = 1; tx = ty = 0; sichern(); await bild(); };
  $('#seiteKnopf').onclick = () => { foto.rueckseite = !foto.rueckseite; FK.zeigSeite($('#seiteKnopf'), foto.rueckseite); sichern(); };
  $('#ansichtWeg').onclick = async () => { if (!await wahl.frage('Dieses Foto löschen?')) return; await kette; await wahl.loeschen(); FK.ansichtZu(); };
})();
