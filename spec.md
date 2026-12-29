# Fundkiste – Spec (Fassung 0.4, 29.12.2026)

**Ziel:** Bei einem Besuch Fotos, Briefe, Urkunden und Gegenstände aufnehmen und dabei reden. Fotos und Ton sind pro Fund eine feste Einheit und gehen am Ende als Paket per AirDrop an den Mac.

**Für wen:** eine Person mit iPhone (iOS 18.4 oder neuer), am Küchentisch, mit dem Kopf beim Gespräch.

**Muss können**
- Besuch anlegen, darin beliebig viele Funde.
- „Neuer Fund“: Ton läuft sofort, Kamera ist offen, Fotos auf demselben Bildschirm. „Fertig“ schließt den Fund.
- „Nur erzählen“: Ton ohne Kamera.
- „Nur Fotos“: Kamera ohne Ton (Wunsch vom 29.12.2026). Das Mikrofon bleibt dabei ganz aus, die Anzeige sagt „Ohne Ton“. Ein Fund lässt sich später mit oder ohne Ton ergänzen.
- Zwei Kamerawege: Foto in der App (Ton läuft weiter) und „Beste Qualität“ (iPhone-Kamera, Ton pausiert solange).
- Funde ansehen, ergänzen, benennen, als „Noch klären“ markieren, löschen.
- Besuch senden: ZIP mit einem Ordner pro Fund (Fotos, Ton, fund.json). Pakete von etwa 40 MB, weil AirDrop bei großen Paketen hängt (Wunsch vom 29.12.2026). Ein Fund bleibt immer ganz, die Fotos bleiben unverändert.
- Jeder Fund merkt sich, ob er übergeben ist. „Besuch senden“ zeigt nur, was noch fehlt oder sich geändert hat. „Alles noch einmal senden“ gibt es zusätzlich.
- Zweiter Weg: alle Pakete auf einmal über „In Dateien sichern“ in iCloud Drive (Wunsch vom 29.12.2026), mit Hinweis, dass sie dann auch bei Apple liegen.
- Warnen, wenn 15 Sekunden lang kaum etwas zu hören ist. Mikrofon umschaltbar, Standard „verstärkt“ (im Vergleich am 29.12.2026 rund 30 dB lauter). Die Warnung hat für jede Einstellung ihre eigene Schwelle.
- Letztes Foto klein neben dem Auslöser, antippen vergrößert, von dort löschbar.
- „Rückseite“: gilt für das nächste Foto, danach wieder aus. Nachträglich änderbar.
- Art des Funds mit einem Tipp, freiwillig: Foto, Brief, Urkunde, Gegenstand.
- Beim Öffnen daran erinnern, wenn Besuche nur auf dem iPhone liegen.
- Aussehen: alter Karteikasten (Wunsch des Nutzers, statt des Designs der Schul-Apps). Ruhig, keine Töne.
- Nach dem ersten Öffnen ohne Internet nutzbar.

**Darf nie passieren**
- Fotos, Ton oder Namen verlassen das iPhone, ohne dass „Senden“ angetippt wurde.
- Ein Fund geht verloren, weil die App abstürzt oder ein Anruf kommt.
- Etwas wird ohne Nachfrage gelöscht.
- Die Aufnahme steht, und die App zeigt trotzdem „läuft“.
- Bei „Nur Fotos“ hört das Mikrofon mit.
- Eingaben werden als HTML ausgeführt.
- Familiennamen oder Funde liegen im öffentlichen Repo.

**Fertig, wenn** (geprüft mit `python3 tests/pruefen.py`)
- Zwei Fotos in einem Fund: der Ton läuft als eine Aufnahme durch.
- Foto und Ton liegen schon vor „Fertig“ im Speicher.
- Bricht der Ton ab, beginnt eine neue Aufnahme im selben Fund.
- Foto aus „Beste Qualität“ wird unverändert gespeichert, danach läuft der Ton wieder.
- Die Warnung kommt bei leisem Ton und verschwindet, sobald jemand spricht.
- „Nur Fotos“ speichert Fotos ohne Mikrofon und ohne Tonstücke, auch nach „Beste Qualität“ und nach einer Unterbrechung.
- Rückseite und Art stehen in `fund.json`, die Rückseite nennt ihre Vorderseite.
- Das Paket lässt sich fehlerfrei entpacken, jeder Fund hat seinen Ordner.
- Nach einem übergebenen Paket sind genau dessen Funde als gesendet vermerkt, auch nach einem Neustart. Abgebrochenes Senden vermerkt nichts.
- Wird ein gesendeter Fund geändert, gilt nur er wieder als offen.
- Löschen fragt nach, bei nicht gesendeten Besuchen mit eigener Warnung.
- Ist der Speicher voll, erscheint eine deutliche Meldung.
- Alles passt auf iPhone-Größen, Knöpfe mindestens 48 px.

**Nur am iPhone prüfbar:** Schärfe der Fotos, Ton beim Auslösen, AirDrop, Anruf während der Aufnahme.
