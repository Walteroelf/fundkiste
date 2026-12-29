# Fundkiste – Spec (Fassung 0.1, 29.12.2026)

**Ziel:** Bei einem Besuch Fotos, Briefe, Urkunden und Gegenstände aufnehmen und dabei reden. Fotos und Ton sind pro Fund eine feste Einheit und gehen am Ende als Paket per AirDrop an den Mac.

**Für wen:** eine Person mit iPhone (iOS 18.4 oder neuer), am Küchentisch, mit dem Kopf beim Gespräch.

**Muss können**
- Besuch anlegen, darin beliebig viele Funde.
- „Neuer Fund“: Ton läuft sofort, Kamera ist offen, Fotos auf demselben Bildschirm. „Fertig“ schließt den Fund.
- „Nur erzählen“: Ton ohne Kamera.
- Zwei Kamerawege: Foto in der App (Ton läuft weiter) und „Beste Qualität“ (iPhone-Kamera, Ton pausiert solange).
- Funde ansehen, ergänzen, benennen, als „Noch klären“ markieren, löschen.
- Besuch senden: ZIP mit einem Ordner pro Fund (Fotos, Ton, fund.json). Große Besuche in mehreren Paketen.
- Nach dem ersten Öffnen ohne Internet nutzbar.

**Darf nie passieren**
- Fotos, Ton oder Namen verlassen das iPhone, ohne dass „Senden“ angetippt wurde.
- Ein Fund geht verloren, weil die App abstürzt oder ein Anruf kommt.
- Etwas wird ohne Nachfrage gelöscht.
- Die Aufnahme steht, und die App zeigt trotzdem „läuft“.
- Eingaben werden als HTML ausgeführt.
- Familiennamen oder Funde liegen im öffentlichen Repo.

**Fertig, wenn** (geprüft mit `python3 tests/pruefen.py`)
- Zwei Fotos in einem Fund: der Ton läuft als eine Aufnahme durch.
- Foto und Ton liegen schon vor „Fertig“ im Speicher.
- Bricht der Ton ab, beginnt eine neue Aufnahme im selben Fund.
- Foto aus „Beste Qualität“ wird unverändert gespeichert, danach läuft der Ton wieder.
- Das Paket lässt sich fehlerfrei entpacken, jeder Fund hat seinen Ordner.
- Löschen fragt nach, bei nicht gesendeten Besuchen mit eigener Warnung.
- Ist der Speicher voll, erscheint eine deutliche Meldung.
- Alles passt auf iPhone-Größen, Knöpfe mindestens 48 px.

**Nur am iPhone prüfbar:** Schärfe der Fotos, Ton beim Auslösen, AirDrop, Anruf während der Aufnahme.
