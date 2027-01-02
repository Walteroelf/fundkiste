'use strict';
/* Stammbaum einer Familie: Datei prüfen, Namen suchen. Hier wird nichts gespeichert und nichts am Stammbaum geändert. */
(() => {
  const text = (x, max) => typeof x === 'string' || typeof x === 'number' ? String(x).replace(/\s+/g, ' ').trim().slice(0, max) : '';
  /* Ergebnis: { personen, familien: [{ id, name, personen: [Nummern], fragen }] }. Passt etwas nicht, gibt es einen Fehler und nichts wird übernommen. */
  const feld = x => Array.isArray(x) ? x : [];
  FK.liesBaum = async datei => {
    const nein = () => Error('Das ist keine Stammbaum-Datei für die Fundkiste. Es wurde nichts geändert.'); let j;
    if (datei.size > 5e6) throw nein(); try { j = JSON.parse(await datei.text()); } catch { throw nein(); }
    const v = j && j.fundkiste_stammbaum; if (!v) throw nein(); if (v === 1) throw Error('Diese Stammbaum-Datei ist alt. Nimm die Datei mit allen Familien.'); if (v !== 2) throw Error('Dieser Stammbaum braucht eine neuere Fassung der App.');
    const da = new Set(), personen = [];
    for (const p of feld(j.personen).slice(0, 5000)) { const x = { id: text(p && p.id, 60), name: text(p && p.name, 80), geboren: text(p && p.geboren, 20), zusatz: text(p && p.zusatz, 120), auch: text(p && p.auch, 200) }; if (x.id && x.name && !da.has(x.id)) { da.add(x.id); personen.push(x); } }
    const familien = feld(j.familien).slice(0, 50).map(f => ({ id: text(f && f.id, 60), name: text(f && f.name, 80), personen: feld(f && f.personen).map(x => text(x, 60)).filter(x => da.has(x)), fragen: [...new Set(feld(f && f.fragen).slice(0, 100).map(x => text(x, 160)).filter(Boolean))] })).filter(f => f.id && f.name);
    if (!personen.length || !familien.length) throw nein(); return { personen, familien };
  };
  /* Alle Personen, die der eigenen Familie zuerst */
  FK.baumFuer = (baum, familie) => { if (!baum) return null; const f = baum.familien.find(x => x.id === familie), m = new Map(baum.personen.map(p => [p.id, p])); return { personen: [...new Set([...(f ? f.personen.map(i => m.get(i)) : []), ...baum.personen])] }; };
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
