'use strict';
/* Platz auf dem iPhone und „Alles prüfen“ vor einem Besuch */
(() => {
  const $ = s => document.querySelector(s), S = FK.S, st = navigator.storage;
  /* Bitte an das iPhone, die Daten nicht von selbst zu löschen. Zusagen muss es das nicht. */
  FK.dauerhaft = async () => { try { return (await st.persisted()) || await st.persist(); } catch { return false; } };
  /* Nur ein Anhalt: Das iPhone nennt, was die App belegen darf, nicht den wirklich freien Platz. */
  FK.platzFrei = async () => { try { const e = await st.estimate(); return e.quota ? e.quota - (e.usage || 0) : Infinity; } catch { return Infinity; } };
  FK.probeRest = () => S.fundWeg('probe').catch(() => {});
  FK.PROBE_MB = 100;
  /* Wirklich schreiben ist die einzige ehrliche Probe. Danach alles wieder weg. */
  const platzReicht = async () => { const teil = new Uint8Array(5e6); try { for (let i = 0; i * 5 < FK.PROBE_MB; i++) await S.put('klein', { id: 'probe-' + i, fund: 'probe', blob: new Blob([teil]) }); return true; } catch { return false; } finally { await FK.probeRest(); } };
  const k = (z, n) => z.toFixed(n).replace('.', ',');
  $('#probe').onclick = async () => {
    const l = $('#probeListe'), sperre = ['#probe', '#einstellungenZu', '#mikrofon', '#objektiv']; let gut = true; const zeile = (was, fehler, text = 'in Ordnung') => { const p = document.createElement('p'); p.textContent = `${was}: ${fehler || text}`; p.dataset.gut = !fehler; if (fehler) gut = false; l.append(p); };
    const sag = t => { let p = $('#probeStand'); if (!p) { p = document.createElement('p'); p.id = 'probeStand'; } p.textContent = t; l.append(p); };
    for (const s of sperre) $(s).disabled = true; l.replaceChildren(); sag('Sag jetzt kurz etwas …');
    try {
      const g = await FK.probeGeraete(); zeile('Kamera', g.kamera, `in Ordnung (Foto in ${k(g.sekunden, 1)} Sekunden, ${k(g.megapixel, 1)} Megapixel)`); zeile('Mikrofon', g.ton); sag('Platz wird geprüft …');
      zeile('Platz', await platzReicht() ? '' : 'zu wenig. Schaff erst Platz auf dem iPhone.');
      zeile('Offline', navigator.serviceWorker && navigator.serviceWorker.controller ? '' : 'noch nicht bereit. Einmal mit Internet öffnen.');
      const d = await FK.dauerhaft(); sag((gut ? 'Alles bereit.' : 'Noch nicht bereit.') + (d ? '' : ' Das iPhone sagt nicht zu, die Daten dauerhaft zu behalten. Sende sie nach dem Besuch bald an den Mac.'));
    } catch (e) { sag('Die Prüfung hat nicht geklappt: ' + (e.message || e)); } finally { for (const s of sperre) $(s).disabled = false; }
  };
})();
