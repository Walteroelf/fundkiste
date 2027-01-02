# Fundkiste

Alte Fotos, Briefe, Urkunden und Gegenstände bei einem Besuch aufnehmen und dabei erzählen. Fotos und Ton bleiben pro Fund eine Einheit und gehen am Ende als Paket per AirDrop an den Mac.

**App:** https://walteroelf.github.io/fundkiste/ (iPhone, iOS 18.4 oder neuer)

## So geht’s
1. Adresse in Safari öffnen, „Teilen“, „Zum Home-Bildschirm“. Danach nur noch von dort öffnen, einmal mit Internet, bis „Bereit für offline“ dasteht.
2. „Neue Familie“, dann für jedes Stück „Neuer Eintrag“ und wählen: „Foto“, „Foto mit Tonaufnahme“ oder „Nur erzählen“. Am Ende „Fertig“.
3. Am Ende „Senden oder in iCloud speichern“ antippen und jedes Paket per AirDrop übergeben oder alle zusammen in iCloud Drive sichern. Erst löschen, wenn alle Pakete auf dem Mac liegen.

## Datenschutz
- Fotos, Ton und Namen liegen nur auf dem iPhone, bis man sie selbst sendet. Wer in iCloud Drive sichert, legt die Pakete auch bei Apple ab. Kein Konto, kein Server, keine Statistik. Verbindungen zu anderen Adressen sind gesperrt.
- Die leere App liefert GitHub Pages aus. GitHub sieht dabei wie jeder Webserver die IP-Adresse.
- Vor der Aufnahme alle Anwesenden fragen.

## Technik
Reines HTML und JavaScript ohne fremde Bibliotheken. Tests: `python3 tests/pruefen.py` (braucht Chrome). Regeln: `spec.md`. Schriften kommen aus dem iPhone, nichts wird nachgeladen.

## Änderungen
- **1.1** (2.1.2027): Aufgeräumt. Familienseite mit großem Plus, Senden hinter dem Zahnrad, Fragen als eigener Eintrag. Am Foto ein Knopf „+ Markieren“ für Personen und Anderes, dazu eine Liste. Stammbaum nur noch in den Einstellungen, eine Datei legt alle Familien an.
- **1.0** (31.12.2026): Stammbaum einer Familie einlesen (Datei vom Mac). Namen auf Fotos daraus wählen, „Gehört zu“ für Briefe und Gegenstände, Fragen kommen mit.
- **0.9** (31.12.2026): Nach dem Foto geht es schneller weiter. Gemerkte Stellen und Personen antippen und anhören. Bekannte Namen werden vorgeschlagen. „Alles prüfen“ in den Einstellungen und Hinweis bei wenig Platz.
- **0.8** (31.12.2026): Querformat. Foto antippen: Zoom, Drehen, Personen mit Karte (Vermutung, Geburtsjahr, andere Meinung). Weniger Knöpfe: Art des Funds und „Familie löschen“ entfallen, „Objektiv“ liegt in den Einstellungen, „Beste Qualität“ heißt „Schärfer neu aufnehmen“.
- **0.7** (31.12.2026): „Merken“ während der Aufnahme, „Wer ist dabei?“, Fragen zum Abhaken je Familie, Personen auf Fotos markieren.
- **0.6** (30.12.2026): „Neue Familie“ und „Neuer Eintrag“ statt „Besuch“ und „Fund“. Beim neuen Eintrag wählt man zwischen Foto, Foto mit Tonaufnahme und Nur erzählen. Mikrofon liegt unter „Einstellungen“. Der Seitenknopf zeigt „Vorderseite“ oder „Rückseite“.
- **0.5** (29.12.2026): Fehler behoben: „gesendet“ stand da, obwohl nichts angekommen war. „Auf dem Mac angekommen“ setzt jetzt nur noch der Mensch, alte Vermerke zählen nicht. Neu: Knopf „In iCloud speichern“ (eine Datei je Besuch). Funde und Besuche durch Wischen von rechts nach links löschen.
- **0.4** (29.12.2026): Senden in kleinen Paketen von etwa 40 MB. Die App merkt sich je Fund, was übergeben ist, und packt nur noch Offenes. Alle Pakete auf einmal in iCloud Drive sichern.
- **0.3** (29.12.2026): „Nur Fotos“: Funde ohne Tonaufnahme, das Mikrofon bleibt dabei aus.
- **0.2.1** (29.12.2026): Mikrofon ist von Anfang an verstärkt, die Warnung bei leisem Ton passt zur Einstellung.
- **0.2** (29.12.2026): Aussehen wie ein alter Karteikasten. Warnung bei leisem Ton, Mikrofon normal oder verstärkt, letztes Foto groß ansehen, Rückseite markieren, Art des Funds, Erinnerung ans Senden.
- **0.1.1** (29.12.2026): Offline-Anzeige robuster, eigener Test für den Start ohne Internet.
- **0.1** (29.12.2026): erste Testfassung.
