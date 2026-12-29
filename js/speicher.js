'use strict';
/* Speicher auf dem Gerät (IndexedDB). Nichts davon geht ins Netz. */
window.FK = {};
FK.S = (() => {
  let db;
  const auf = () => db ? Promise.resolve(db) : new Promise((res, rej) => {
    const o = indexedDB.open('fundkiste', 1);
    o.onupgradeneeded = () => {
      o.result.createObjectStore('besuche', { keyPath: 'id' });
      o.result.createObjectStore('funde', { keyPath: 'id' }).createIndex('besuch', 'besuch');
      for (const s of ['fotos', 'ton']) o.result.createObjectStore(s, { keyPath: 'id' }).createIndex('fund', 'fund');
    };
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
    id: () => Date.now().toString(36).padStart(9, '0') + '-' + Math.random().toString(36).slice(2, 8),
    put: (s, x) => lauf(s, 'readwrite', t => t.objectStore(s).put(x)),
    get: (s, k) => lauf(s, 'readonly', t => t.objectStore(s).get(k)),
    alle: (s, index, k) => lauf(s, 'readonly', t => index ? t.objectStore(s).index(index).getAll(k) : t.objectStore(s).getAll()),
    del: (s, k) => lauf(s, 'readwrite', t => { t.objectStore(s).delete(k); }),
    async fundWeg(id) {
      const [f, t] = [await this.alle('fotos', 'fund', id), await this.alle('ton', 'fund', id)];
      await lauf(['funde', 'fotos', 'ton'], 'readwrite', x => { f.forEach(y => x.objectStore('fotos').delete(y.id)); t.forEach(y => x.objectStore('ton').delete(y.id)); x.objectStore('funde').delete(id); });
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
