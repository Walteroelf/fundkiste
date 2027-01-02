'use strict';
/* Speicher auf dem Gerät (IndexedDB). Nichts davon geht ins Netz. */
window.FK = {};
FK.S = (() => {
  let db;
  /* Nur ergänzen, nie löschen: Vorhandene Daten bleiben. „klein“ (ab 0.9) sind Vorschaubilder, sie lassen sich jederzeit neu machen. */
  const umbau = (d, alt) => {
    if (alt < 1) {
      d.createObjectStore('besuche', { keyPath: 'id' });
      d.createObjectStore('funde', { keyPath: 'id' }).createIndex('besuch', 'besuch');
      for (const s of ['fotos', 'ton']) d.createObjectStore(s, { keyPath: 'id' }).createIndex('fund', 'fund');
    }
    if (alt < 2) d.createObjectStore('klein', { keyPath: 'id' }).createIndex('fund', 'fund');
    if (alt < 3) d.createObjectStore('ablage', { keyPath: 'id' }); /* ab 1.1: der Stammbaum */
  };
  const auf = () => db ? Promise.resolve(db) : new Promise((res, rej) => {
    const o = indexedDB.open('fundkiste', 3);
    o.onupgradeneeded = e => umbau(o.result, e.oldVersion);
    o.onerror = () => rej(o.error);
    o.onsuccess = () => { db = o.result; db.onclose = db.onversionchange = () => { try { db.close(); } catch {} db = null; }; res(db); };
  });
  const lauf = async (stores, art, f) => {
    const d = await auf();
    return new Promise((res, rej) => {
      const t = d.transaction(stores, art), r = f(t);
      t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error || Error('Speicherfehler'));
    });
  };
  return {
    umbau,
    zahl: (s, index, k) => lauf(s, 'readonly', t => t.objectStore(s).index(index).count(k)),
    /* Vorschaubild nur ablegen, wenn es das Foto noch gibt */
    kleinDazu: x => lauf(['fotos', 'klein'], 'readwrite', t => { t.objectStore('fotos').count(x.id).onsuccess = e => { if (e.target.result) t.objectStore('klein').put(x); }; }),
    fotoWeg: id => lauf(['fotos', 'klein'], 'readwrite', t => { t.objectStore('fotos').delete(id); t.objectStore('klein').delete(id); }),
    id: () => Date.now().toString(36).padStart(9, '0') + '-' + Math.random().toString(36).slice(2, 8),
    put: (s, x) => lauf(s, 'readwrite', t => t.objectStore(s).put(x)),
    get: (s, k) => lauf(s, 'readonly', t => t.objectStore(s).get(k)),
    alle: (s, index, k) => lauf(s, 'readonly', t => index ? t.objectStore(s).index(index).getAll(k) : t.objectStore(s).getAll()),
    del: (s, k) => lauf(s, 'readwrite', t => { t.objectStore(s).delete(k); }),
    async fundWeg(id) {
      const teile = {}; for (const s of ['fotos', 'ton', 'klein']) teile[s] = (await this.alle(s, 'fund', id)).map(y => y.id);
      await lauf(['funde', 'fotos', 'ton', 'klein'], 'readwrite', x => { for (const s in teile) for (const y of teile[s]) x.objectStore(s).delete(y); x.objectStore('funde').delete(id); });
    },
    async besuchWeg(id) { for (const f of await this.alle('funde', 'besuch', id)) await this.fundWeg(f.id); await this.del('besuche', id); },
    /* Tonstücke zu ganzen Aufnahmen zusammensetzen, in der richtigen Reihenfolge */
    async aufnahmen(fund) {
      const m = new Map();
      for (const t of (await this.alle('ton', 'fund', fund)).sort((a, b) => a.start - b.start || a.nr - b.nr)) { if (!m.has(t.aufnahme)) m.set(t.aufnahme, []); m.get(t.aufnahme).push(t); }
      return [...m.values()].map(s => ({ start: s[0].start, ende: s[s.length - 1].zeit, typ: s[0].typ, mikrofon: s[0].mikrofon || 'normal', blob: new Blob(s.map(t => t.blob), { type: s[0].typ }) }));
    }
  };
})();
