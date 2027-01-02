'use strict';
/* ZIP ohne Verdichtung (Fotos und Ton sind schon verdichtet) und Inhalt eines Besuchspakets. */
(() => {
  const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = async blob => { let c = -1; for (let p = 0; p < blob.size; p += 4194304) for (const b of new Uint8Array(await blob.slice(p, p + 4194304).arrayBuffer())) c = T[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  FK.zip = async dateien => {
    const teile = [], ende = []; let pos = 0, endLaenge = 0;
    for (const { name, blob, zeit } of dateien) {
      const n = new TextEncoder().encode(name), d = new Date(zeit), c = await crc(blob);
      const kopf = (zentral) => {
        const v = new DataView(new ArrayBuffer(zentral ? 46 : 30)); let p = 0; const w = x => { v.setUint16(p, x, true); p += 2; }, l = x => { v.setUint32(p, x, true); p += 4; };
        l(zentral ? 0x02014b50 : 0x04034b50); if (zentral) w(20); w(20); w(0x0800); w(0);
        w(d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1); w(d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate());
        l(c); l(blob.size); l(blob.size); w(n.length); w(0); if (zentral) { w(0); w(0); w(0); l(0); l(pos); } return v.buffer;
      };
      ende.push(kopf(true), n); endLaenge += 46 + n.length; teile.push(kopf(false), n, blob); pos += 30 + n.length + blob.size;
    }
    const v = new DataView(new ArrayBuffer(22)); v.setUint32(0, 0x06054b50, true); v.setUint16(8, dateien.length, true); v.setUint16(10, dateien.length, true); v.setUint32(12, endLaenge, true); v.setUint32(16, pos, true);
    return new Blob([...teile, ...ende, v.buffer], { type: 'application/zip' });
  };
  FK.pakete = (funde, grenze, groesse) => { const r = []; let s = 0; for (const f of funde) { const g = groesse(f); if (!r.length || s + g > grenze) { r.push([]); s = 0; } r[r.length - 1].push(f); s += g; } return r; };
  const zwei = n => String(n).padStart(2, '0');
  const sauber = s => s.normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 50).trim().replace(/ /g, '-');
  const uhr = t => { const d = new Date(t); return zwei(d.getHours()) + zwei(d.getMinutes()) + zwei(d.getSeconds()); };
  const tag = t => { const d = new Date(t); return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`; };
  const endung = typ => /png/.test(typ) ? 'png' : /hei/.test(typ) ? 'heic' : /jpe?g/.test(typ) ? 'jpg' : /webm/.test(typ) ? 'webm' : /mp4|aac|m4a/.test(typ) ? 'm4a' : 'bin';
  /* Wo liegt ein Zeitpunkt im Ton? k = welche Aufnahme (-1: keine) */
  FK.imTon = (z, ton) => { const k = ton.findIndex(t => z >= t.start && z <= t.ende + 2500); return { k, sekunde: k < 0 ? null : Math.round((z - ton[k].start) / 100) / 10 }; };
  const stelle = (z, ton, j) => { const { k, sekunde } = FK.imTon(z, ton); return { zeit: new Date(z).toISOString(), ton: k < 0 ? null : j.ton[k].datei, sekunde }; };
  const json = (name, x) => ({ name, zeit: Date.now(), blob: new Blob([JSON.stringify(x, null, 1)]) });
  /* Ergebnis: [{ name, blob }] , je Paket eine ZIP-Datei */
  FK.GRENZE = 40e6; /* AirDrop hängt bei großen Paketen */
  FK.GRENZE_ICLOUD = 400e6;
  FK.packe = async (besuch, grenze = FK.GRENZE, stand = () => {}, nur = () => true) => {
    const alle = (await FK.S.alle('funde', 'besuch', besuch.id)).sort((a, b) => a.nr - b.nr), funde = alle.filter(nur), voll = [];
    const wurzel = [tag(besuch.zeit), sauber(besuch.name)].filter(Boolean).join('_');
    for (const f of funde) {
      const fotos = (await FK.S.alle('fotos', 'fund', f.id)).sort((a, b) => a.zeit - b.zeit), ton = await FK.S.aufnahmen(f.id);
      const ordner = `${wurzel}/${['Fund-' + zwei(f.nr), sauber(f.name || '')].filter(Boolean).join('_')}/`;
      const j = { fund: f.nr, name: f.name || '', art: f.art || '', noch_klaeren: !!f.klaeren, begonnen: new Date(f.zeit).toISOString(), ton: [], fotos: [] }, d = [];
      ton.forEach((t, i) => { const datei = `ton-${zwei(i + 1)}_${uhr(t.start)}.${endung(t.typ)}`; j.ton.push({ datei, start: new Date(t.start).toISOString(), ende: new Date(t.ende).toISOString(), mikrofon: t.mikrofon }); d.push({ name: ordner + datei, blob: t.blob, zeit: t.start }); });
      let vorn = null;
      fotos.forEach((b, i) => {
        const datei = `foto-${zwei(i + 1)}_${uhr(b.zeit)}${b.rueckseite ? '_Rueckseite' : ''}.${endung(b.blob.type)}`, k = ton.findIndex(t => b.zeit >= t.start && b.zeit <= t.ende + 1000);
        j.fotos.push({ datei, zeit: new Date(b.zeit).toISOString(), breite: b.breite, hoehe: b.hoehe, kamera: b.weg, drehung: b.drehung || 0, personen: (b.personen || []).map((q, n) => ({ nummer: n + 1, art: q.art || 'person', x: q.x, y: q.y,
          stellen: (q.zeiten || []).map(z => stelle(z, ton, j)).filter(s => s.ton).map(s => ({ ton: s.ton, sekunde: s.sekunde })),
          meinungen: (q.meinungen || [{ name: q.name || '' }]).filter(m => m.name || m.geboren || m.notiz || m.wer).map(m => ({ name: m.name || '', sicher: !!m.sicher, geboren: m.geboren || '', wer: m.wer || '', notiz: m.notiz || '', ...(m.stamm ? { stamm: m.stamm } : {}) })) })), rueckseite: !!b.rueckseite, rueckseite_von: b.rueckseite ? vorn : null, waehrend_ton: k < 0 ? null : j.ton[k].datei, sekunde_im_ton: k < 0 ? null : Math.round((b.zeit - ton[k].start) / 100) / 10 });
        if (!b.rueckseite) vorn = datei;
        d.push({ name: ordner + datei, blob: b.blob, zeit: b.zeit });
      });
      j.gehoert = (f.gehoert || []).map(p => ({ name: p.name, geboren: p.geboren || '', ...(p.stamm ? { stamm: p.stamm } : {}) }));
      j.merken = (f.marken || []).map(z => stelle(z, ton, j));
      d.push(json(ordner + 'fund.json', j)); voll.push({ f, d, g: d.reduce((s, x) => s + x.blob.size, 0) });
    }
    const p = FK.pakete(voll, grenze, x => x.g), r = [];
    for (const [i, x] of p.entries()) {
      stand(i + 1, p.length); const a = x[0].f.nr, e = x[x.length - 1].f.nr, teil = `_Fund-${zwei(a)}${e > a ? '-bis-' + zwei(e) : ''}`;
      const blob = await FK.zip([json(`${wurzel}/besuch${teil}.json`, { besuch: besuch.name, stand: new Date().toISOString(), dabei: besuch.dabei || '', stammbaum: besuch.baumId || '', fragen: (besuch.fragen || []).map(x => ({ text: x.text, erledigt: !!x.erledigt })), begonnen: new Date(besuch.zeit).toISOString(), paket: i + 1, von: p.length, funde_gesamt: alle.length, fund_nummern: alle.map(f => f.nr) }), ...x.flatMap(y => y.d)]);
      const datei = new File([blob], `Fundkiste_${wurzel}${teil}.zip`, { type: 'application/zip' }); datei.funde = x.map(y => y.f); r.push(datei);
    }
    return r;
  };
})();
