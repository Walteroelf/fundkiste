'use strict';
/* Stammbaum einer Familie: Datei prüfen, Namen suchen. Hier wird nichts gespeichert und nichts am Stammbaum geändert. */
(() => {
  const text = (x, max) => typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\s+/g, ' ').trim().slice(0, max) : '';
  /* Ergebnis: { baum: { name, personen }, fragen: [] }. Passt etwas nicht, gibt es einen Fehler und nichts wird übernommen. */
  FK.liesBaum = async datei => {
    const nein = () => Error('Das ist keine Stammbaum-Datei für die Fundkiste. Es wurde nichts geändert.'); let j;
    if (datei.size > 2e6) throw nein(); try { j = JSON.parse(await datei.text()); } catch { throw nein(); }
    if (!j || !Array.isArray(j.personen) || !j.fundkiste_stammbaum) throw nein(); if (j.fundkiste_stammbaum !== 1) throw Error('Dieser Stammbaum braucht eine neuere Fassung der App.');
    const da = new Set(), personen = [];
    for (const p of j.personen.slice(0, 2000)) { const x = { id: text(p && p.id, 60), name: text(p && p.name, 80), geboren: text(p && p.geboren, 20), zusatz: text(p && p.zusatz, 120), auch: text(p && p.auch, 200) }; if (x.id && x.name && !da.has(x.id)) { da.add(x.id); personen.push(x); } }
    if (!personen.length) throw nein();
    return { baum: { name: text(j.name, 80) || 'ohne Namen', personen }, fragen: (Array.isArray(j.fragen) ? j.fragen : []).slice(0, 100).map(f => text(f, 160)).filter(Boolean) };
  };
  /* ä findet man auch mit a, ß mit ss; Groß und Klein ist gleich. */
  const glatt = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss');
  const teile = s => glatt(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  /* Jedes getippte Wort muss ein Namensteil sein oder ihn beginnen, die Reihenfolge ist egal. */
  FK.sucheNamen = (liste, eingabe) => { const t = teile(eingabe); return liste.filter(p => { const w = teile(p.name + ' ' + (p.auch || '')); return t.every(x => w.some(y => y.startsWith(x))); }); };
  /* Dieselbe Person? Mit Nummer zählt die Nummer, sonst Name und Geburtsjahr. */
  FK.schluessel = p => [p.stamm ? '#' + p.stamm : '', (p.name || '').trim() ? glatt(p.name).trim() + '|' + glatt(p.geboren).trim() : ''].filter(Boolean);
  /* Bekannte aus Fotos und Einträgen (zuerst, die neuesten vorn), dann der Rest des Stammbaums */
  FK.namensListe = (bekannte, baum) => {
    const stamm = new Map((baum ? baum.personen : []).map(p => [p.id, { ...p, stamm: p.id }])), aus = [], da = new Set();
    const nimm = p => { const s = FK.schluessel(p); if (!s.length || s.some(x => da.has(x))) return; s.forEach(x => da.add(x)); aus.push(p); };
    for (const b of bekannte) if ((b.name || '').trim()) nimm(b.stamm && stamm.get(b.stamm) || { name: b.name.trim(), geboren: (b.geboren || '').trim(), ...(b.stamm ? { stamm: b.stamm } : {}) });
    for (const p of stamm.values()) nimm(p);
    return aus.filter(x => x.geboren || x.stamm || !aus.some(y => y.geboren && glatt(y.name) === glatt(x.name)));
  };
  /* Knopf mit Name, Jahr und kleinem Zusatz */
  FK.namensKnopf = (p, f) => { const k = document.createElement('button'); k.className = 'knopf leise name'; k.append(p.name + (p.geboren ? ', ' + p.geboren : '')); if (p.zusatz) { const z = document.createElement('small'); z.textContent = p.zusatz; k.append(z); } k.onclick = f; return k; };
})();
