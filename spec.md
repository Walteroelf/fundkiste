# Fundkiste – Spec (Fassung 1.1, 2.1.2027)

**Neu in 1.1 (Wunsch vom 2.1.2027)** – geht allem Älteren unten vor. Regel: **Jede Seite hat einen großen Knopf für das Wichtigste, Seltenes liegt dahinter.**
- **Stammbaum nur noch in den Einstellungen der Startseite**, nirgends sonst. Eine Datei enthält alle Familien. Nach dem Einlesen stehen die Familien fertig auf der Startseite („vorbereitet, noch leer“), mit ihren Fragen. Noch einmal einlesen legt nichts doppelt an. Den Stammbaum entfernen lässt Familien, Einträge und Fragen stehen.
- Namen werden aus allen Familien vorgeschlagen, die eigenen zuerst. So geht auch eine selbst angelegte Familie für einen Zweig.
- Eine vorbereitete Familie bekommt ihr Datum mit dem ersten Eintrag. Leere Familien mahnen nicht ans Senden.
- **Familienseite:** großes „+ Neuer Eintrag“, darunter die Einträge, darunter die Fragen. Hinter dem Zahnrad: „Wer ist dabei?“ und „Senden oder in iCloud speichern“.
- **Frage aufschreiben** ist eine Wahl bei „Neuer Eintrag“. Antippen hakt ab, Wischen und „Löschen“ entfernt (wie bei Einträgen). Mehr als drei: nur die ersten drei offenen und „Alle Fragen zeigen“.
- **Foto:** großer Knopf „+ Markieren“, dann „Tippe auf die Stelle“. Nur so entsteht eine Markierung, nie durch einen bloßen Tipp aufs Foto. Auch dicht neben einer vorhandenen Markierung.
- Eine Markierung ist eine **Person** oder **Anderes** (Haus, Uniform, Inschrift: „Was ist das?“ und Notiz, eckig gezeichnet). Gemeinsame Nummern.
- Unter dem Foto stehen alle Markierungen als Liste, Antippen öffnet die Karte. Drehen, Rückseite, Löschen und „Schärfer neu aufnehmen“ liegen hinter „…“.
- Beim Eintrag hat jedes kleine Foto ein Plus, das direkt zum Markieren führt.

**Neu in 1.0 (Wunsch vom 31.12.2026)** – geht allem Älteren unten vor.
- **Stammbaum einlesen:** Knopf auf der Familienseite. Die Datei (JSON, am Mac erzeugt) enthält nur diese Familie: Personen mit Nummer, Name, Geburtsjahr, Zusatz („Vater von …“), anderen Namen (Ehename, Rufname) und dazu Fragen. Danach steht dort nur noch „Stammbaum: …“, Antippen entfernt ihn nach Nachfrage. Markierungen und Fragen bleiben.
- Falsche oder kaputte Dateien ändern nichts und ergeben eine klare Meldung. Inhalte werden nie als HTML ausgeführt. Fragen, die es schon gibt, kommen nicht doppelt.
- **Vorschläge** auf der Personenkarte kommen auch aus dem Stammbaum, mit Zusatz. Gesucht wird in allen Namensteilen, auch Ehe- und Rufname, ä/ö/ü auch ohne Punkte. Gewählte Personen behalten ihre Stammbaum-Nummer (im Paket: „stamm“). Wird der Name von Hand geändert, entfällt sie. Vater und Sohn gleichen Namens dürfen auf demselben Foto stehen.
- **„Gehört zu“** beim Eintrag: eine oder mehrere Personen, aus den Vorschlägen oder frei geschrieben. Antippen entfernt sie wieder.
- Der Stammbaum wird in der App nie geändert. Er geht nicht ins Paket, nur sein Name und die Nummern der gewählten Personen.
- Ab vier Fragen zeigt die Familienseite nur die ersten drei offenen und „Alle Fragen zeigen“.
- Von Lebenden steht höchstens der Name in der Datei. Die Dateien liegen nie im Repo.

**Neu in 0.9 (Wunsch vom 31.12.2026)** – geht allem Älteren unten vor.
- **Schneller nach dem Foto:** Das kleine Bild erscheint sofort (aus dem Kamerabild). Wer es zu früh antippt, kommt von selbst in die große Ansicht, sobald das Foto gespeichert ist. Die Bildgröße wird aus dem Dateikopf gelesen, nicht durch Öffnen des ganzen Bildes. Das gespeicherte Foto bleibt in voller Größe und unverändert.
- **Kleine Vorschaubilder** liegen in einem eigenen Speicher („klein“). Sie gehen nie ins Paket und verschwinden mit dem Foto. Vorhandene Daten bleiben beim Umstellen erhalten.
- Beim Tippen auf der Personenkarte wird höchstens ein Speichervorgang vorgemerkt, die letzte Eingabe geht nie verloren.
- **Stellen anhören:** Beim Eintrag steht unter jeder Aufnahme, was gemerkt wurde (Stern) und wer dort markiert wurde. Antippen spielt ab kurz davor, noch einmal antippen hält an. Auf der Personenkarte genauso, aber nie während einer Aufnahme.
- **Bekannte Namen:** Unter dem Namensfeld stehen Personen, die in dieser Familie schon markiert sind, höchstens sechs, beim Tippen passend gefiltert. Gleiche Namen mit anderem Geburtsjahr stehen getrennt da. Antippen übernimmt Name und Geburtsjahr, nie „Sicher“.
- **Wenig Platz:** Sind laut iPhone weniger als 500 MB frei, steht das vor der Aufnahme in der Auswahl. Diese Angabe ist nur ein Anhalt.
- **„Alles prüfen“** in den Einstellungen: macht ein Probefoto und drei Sekunden Ton, schreibt 100 MB zur Probe, fragt nach dauerhaftem Speicher und Offline-Betrieb. Nichts davon bleibt gespeichert. „Alles bereit“ steht nur da, wenn alles geklappt hat.

**Neu in 0.8 (Wunsch vom 31.12.2026)** – geht allem Älteren unten vor. Regel: **Ein Knopf ist nur da, wenn man ihn gerade braucht.**
- Die ganze App dreht sich mit ins Querformat. Beim Aufnehmen liegt das Bild links, die Knöpfe rechts.
- Die Art (Foto, Brief, Urkunde, Gegenstand) wird nicht mehr gewählt. Alte Angaben bleiben im Paket.
- Beim Aufnehmen nur: Auslöser, letztes Foto, „Fertig“, Vorderseite/Rückseite, „Merken“ (nur mit Ton), „Fragen“ (nur wenn welche offen sind).
- „Objektiv“ liegt in den Einstellungen. „Beste Qualität“ heißt jetzt „Schärfer neu aufnehmen“ und steht in der großen Ansicht des letzten Fotos. Das alte Foto bleibt.
- Beim Eintrag ein einziger Knopf „Ergänzen“ mit derselben Auswahl wie „Neuer Eintrag“. Unter den Fotos keine Knöpfe: Foto antippen.
- **Große Ansicht:** Personen markieren, „Drehen“ (Vierteldrehung, Original unverändert), Vorderseite/Rückseite, Löschen mit Nachfrage.
- Eigener Zoom mit zwei Fingern: Das Bild wird größer, die Markierungen bleiben gleich groß.
- Markierung: Ring mit Nummer. Durchgezogen = sicher, gestrichelt = vermutet oder umstritten, „?“ = unbekannt.
- **Personenkarte:** Name, Sicher/Vermutet (ohne Wahl: vermutet), Geboren, Sagt wer (aus „Wer ist dabei?“), Notiz, „Andere Meinung“. Alles freiwillig. Läuft der Ton, wird die Stelle gemerkt.
- Familienseite: oben „Wer ist dabei?“ und Fragen, dann „Neuer Eintrag“ und Liste, unten „Senden“. Familie löschen nur durch Wischen auf der Startseite.

**Neu in 0.7 (Wunsch vom 31.12.2026)**
- **Merken:** Knopf während der Tonaufnahme, hält den Zeitpunkt fest (`fund.json`: `merken` mit Tondatei und Sekunde). Ohne Ton gibt es ihn nicht.
- **Wer ist dabei?** Freies Feld beim Anlegen der Familie, später änderbar.
- **Fragen:** pro Familie eine Liste zum Abhaken, auch während der Aufnahme (der Ton läuft weiter). Löschen nur mit Nachfrage.
- **Personen auf Fotos:** im Foto auf ein Gesicht tippen, es bekommt eine Nummer und auf Wunsch einen Namen. Geht beim Eintrag und am letzten Foto während der Aufnahme. Das Foto selbst bleibt unverändert.
- „Wer ist dabei“ und Fragen stehen in `besuch…json`. Werden sie nach dem Senden geändert, gilt die Familie wieder als offen (der letzte Eintrag wird noch einmal mitgeschickt).

**Neu in 0.6 (Wunsch vom 30.12.2026)** – geht den älteren Punkten unten vor:
- Sichtbar heißt ein „Besuch“ jetzt **Familie** („Neue Familie“), ein „Fund“ jetzt **Eintrag** („Neuer Eintrag“). Gespeicherte Daten und Paketnamen bleiben gleich, damit nichts verloren geht und der Mac sie weiter lesen kann.
- „Neuer Eintrag“ öffnet eine Auswahl: „Foto“ (ohne Ton), „Foto mit Tonaufnahme“, „Nur erzählen“, dazu „Abbrechen“. Erst die Wahl legt etwas an.
- Einstellungen (auch Mikrofon „verstärkt“ oder „normal“) liegen hinter dem Knopf „Einstellungen“ auf der Startseite. „Objektiv“ bleibt an der Kamera, weil man es beim Fotografieren braucht.
- Der Seitenknopf zeigt, welche Seite gemeint ist: „Vorderseite“, nach dem Antippen „Rückseite“. Nach dem Foto wieder „Vorderseite“. Beim gespeicherten Foto genauso.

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
- Ob ein Paket ankommt, kann die App nicht erkennen. Sie behauptet es deshalb nie selbst: Erst wenn der Nutzer am Mac nachgesehen hat und „Auf dem Mac angekommen“ antippt, gilt ein Fund als angekommen (Fehler in 0.4: „gesendet“ stand schon nach der Übergabe da). „Besuch senden“ zeigt nur, was noch fehlt oder sich geändert hat. „Alles noch einmal senden“ gibt es zusätzlich.
- Eigener Knopf „In iCloud speichern“ (Wunsch vom 29.12.2026): der ganze offene Besuch als eine einzige Datei (erst über 400 MB mehrere), weil kleine Pakete nur für AirDrop nötig sind. Eine Web-App darf nicht selbst in iCloud schreiben, deshalb geht der Knopf über „In Dateien sichern“. Mit Hinweis, dass die Datei dann auch bei Apple liegt.
- Funde und Besuche in den Listen durch Wischen löschen (Wunsch vom 29.12.2026): von rechts nach links wischen, dann rechts „Löschen“ antippen. In die andere Richtung passiert nichts. Bei Funden ist das Antippen die Bestätigung. Ein Besuch, der noch nicht auf dem Mac bestätigt ist, fragt zusätzlich nach.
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
- Etwas wird durch eine einzige Berührung gelöscht. Wischen allein löscht nie.
- Die App sagt „angekommen“ oder „gesendet“, ohne dass es jemand bestätigt hat.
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
- Senden allein vermerkt nichts, auch nicht, wenn das Teilen-Fenster Erfolg meldet. „Auf dem Mac angekommen“ vermerkt genau die Funde des Pakets, auch nach einem Neustart, und lässt sich zurücknehmen.
- Alte Vermerke „gesendet“ aus 0.4 zählen nicht.
- Wird ein angekommener Fund geändert, gilt nur er wieder als offen.
- Wischen zeigt „Löschen“, löscht aber nichts und öffnet den Eintrag nicht. Senkrechtes Rollen löst es nicht aus.
- Löschen fragt nach, bei nicht gesendeten Besuchen mit eigener Warnung.
- Ist der Speicher voll, erscheint eine deutliche Meldung.
- Alles passt auf iPhone-Größen, Knöpfe mindestens 48 px.

**Nur am iPhone prüfbar:** Schärfe der Fotos, Ton beim Auslösen, AirDrop, Anruf während der Aufnahme.
