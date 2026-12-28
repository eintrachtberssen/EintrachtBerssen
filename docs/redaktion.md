# Anleitung: Beiträge schreiben

Für alle, die auf der Vereinsseite Beiträge veröffentlichen. Du brauchst nur einen Browser.

## Einmalig: Zugang einrichten

Du brauchst **kein GitHub-Konto** – nur eine E-Mail-Adresse, die du abrufst.

1. Die Person, die die Seite betreut, lädt dich in Pages CMS mit deiner E-Mail-Adresse ein.
2. Du bekommst eine **E-Mail von Pages CMS**. Auf den Link darin klicken.
3. Später meldest du dich unter <https://app.pagescms.org> an: deine E-Mail-Adresse eingeben und auf den **Anmeldelink** klicken, der dir dann zugeschickt wird. Ein Passwort gibt es nicht.
4. Das Projekt **EintrachtBerssen** auswählen. Fertig.

Kommt keine E-Mail an? Bitte im Spam-Ordner nachsehen. Die Adresse muss genau die sein, mit der du eingeladen wurdest.

**Du hast schon ein GitHub-Konto?** Dann geht es auch so: Benutzernamen an die Betreuung schicken, die Einladung von GitHub annehmen und bei Pages CMS mit **Sign in with GitHub** anmelden.

> Tipp: Lege dir ein Lesezeichen auf app.pagescms.org an.

## Neuen Beitrag schreiben

1. Links auf **Beiträge** klicken, dann oben rechts auf **Add an entry** (Neuer Eintrag).
2. Felder ausfüllen:
   - **Titel** – kurz und aussagekräftig, z. B. „D-Juniorinnen holen den Kreispokal“.
   - **Datum** – heutiges Datum (bestimmt die Reihenfolge). Ein Datum in der Zukunft plant den Beitrag für später, siehe unten.
   - **Tags** – *wichtig!* Hier legst du fest, wo der Beitrag erscheint:
     - einen Beitrag mit „Tennis“ siehst du auf der Tennis-Seite,
     - einen mit „D-Juniorinnen“ bei den D-Juniorinnen **und** automatisch unter Juniorinnen und Fußball.
     - Mehrere Tags sind erlaubt (z. B. „1. Herren“ + „Sponsoren“).
   - **Titelbild** – erscheint groß in der Übersicht. Querformat sieht am besten aus. Plakate im Hochformat werden dort ganz gezeigt, mit unscharfem Rand.
   - **Text** – wie in Word: fett, Listen, Links, Bilder einfügen.
   - **Bildergalerie** – optional mehrere Fotos, die unter dem Text als Galerie erscheinen.
3. Oben rechts auf **Save** (Speichern) klicken.
4. Nach **etwa 2 Minuten** ist der Beitrag online – auf der Startseite, unter „Aktuelles“ und auf allen Seiten der gewählten Tags.

### Gute Bilder

- Fotos vom Handy kannst du direkt hochladen.
- Handyfotos enthalten oft den **Aufnahmeort**. Auf der Homepage wird er automatisch entfernt. Die Originaldatei bleibt aber in unserem öffentlichen GitHub-Projekt einsehbar. Bei Fotos von privaten Orten deshalb vorher am Handy den Standort aus dem Foto entfernen.
- Bitte nur Bilder, auf denen die Abgebildeten mit der Veröffentlichung einverstanden sind – bei Kindern die Eltern.

## Beitrag für später planen

Du kannst einen Beitrag schon heute fertig schreiben und erst später erscheinen lassen:

- Trage beim **Datum** einfach den gewünschten Tag in der Zukunft ein und speichere.
- Bis dahin ist der Beitrag nur in der Eingabemaske sichtbar, nicht auf der Homepage.
- An dem Tag erscheint er automatisch kurz nach Mitternacht.
- Soll er doch sofort online gehen: Datum auf heute ändern und speichern.

So lassen sich Beiträge auch gegenlesen, bevor sie erscheinen: in die Zukunft datieren, von einer zweiten Person prüfen lassen, dann aufs gewünschte Datum setzen.

## Beitrag ändern oder löschen

- **Ändern:** *Beiträge* → Beitrag anklicken → ändern → **Save**.
- **Löschen:** Beitrag öffnen → Menü (⋯) → **Delete**.

## Spielplan einer Mannschaft

Unter **Abteilungen & Teams** gibt es für jede Mannschaft drei Felder. Ist mindestens eins ausgefüllt, erscheint auf der Teamseite ein Bereich „Spielplan“:

- **Spielplan** – Spiele selbst eintragen, z. B. als Liste („Sa 14.03., 15:00 Uhr – Heimspiel gegen …“) oder als Tabelle.
- **fussball.de-Widget** – den Spielplan direkt von fussball.de anzeigen:
  1. Auf [fussball.de](https://www.fussball.de) die Mannschaft aufrufen und **Widget** bzw. „Für deine Webseite“ wählen.
  2. Als Webseite die Vereinsdomain angeben (`eintracht-berssen.de`), Anzeige wählen (z. B. Spielplan oder Tabelle) und den Code erzeugen.
  3. fussball.de zeigt zwei Kästen: „Einbindung des API-Javascripts im `<head>`-Bereich“ und „Einbindung des Widgets im `<body>`-Bereich“. Es genügt, den Code aus dem **`<body>`-Kasten** in das Feld zu kopieren (beide Kästen zusammen gehen auch). Das Skript aus dem `<head>`-Kasten lädt die Seite selbst.
  4. Speichern. Wichtig: Das Widget erscheint nur auf der Website, die bei fussball.de eingetragen ist – also z. B. erst nach dem Umzug auf `eintracht-berssen.de`, wenn es dafür angelegt wurde.

**Tabelle:** Genauso gibt es das Feld **fussball.de-Widget Tabelle**. Auf fussball.de für die Mannschaft ein zweites Widget mit der Anzeige *Tabelle* erzeugen und den Code aus dem `<body>`-Kasten dort einfügen. Auf der Teamseite erscheint dann unter dem Spielplan ein Bereich „Tabelle“. Bleibt das Feld leer, gibt es keinen Tabellen-Bereich.

Die Widgets laden aus Datenschutzgründen erst, wenn Besucher auf „Inhalt laden“ klicken – ein Klick lädt Spielplan und Tabelle zusammen. Wer dabei das Häkchen „fussball.de-Inhalte künftig immer laden“ setzt, sieht die Widgets in diesem Browser danach überall sofort (widerrufen: ganz unten auf der Datenschutz-Seite). Der Vereinsspielplan aller Mannschaften steht auf der Fußball-Seite.

**meinspielplan.de (z. B. Volleyball):** Für Ligen auf meinspielplan.de gibt es zwei weitere Felder:

- **meinspielplan.de – Link zum Spielplan**, z. B. `https://www.meinspielplan.de/plan/zsPkN2`
- **meinspielplan.de – Name unserer Mannschaft**, genau so geschrieben wie im Spielplan (bei der Volleyball-Hobbyliga: `Berßen`)

Die Seite holt sich Spiele, Ergebnisse und Tabelle beim Bauen selbst und zeigt sie als eigene Übersicht an: nächstes Spiel, Bilanz, alle Spiele der Mannschaft und die komplette Tabelle. Da die Seite jede Nacht neu gebaut wird, stehen neue Ergebnisse spätestens am nächsten Morgen auf der Homepage (sofort: auf GitHub unter *Actions* den Bau von Hand starten). Besucher laden dabei nichts von meinspielplan.de – es ist kein Klick auf „Inhalt laden“ nötig. Ist meinspielplan.de einmal nicht erreichbar, steht dort nur ein Link zum Spielplan.

## Termine und Spiele

Unter **Termine** pflegst du alles, was ansteht: Vereinstermine (Generalversammlung, Feste), Turniere und Spiele. Jeder Eintrag erscheint

- in der **Terminübersicht** (Verein → Termine), solange er noch nicht vorbei ist,
- in der Karte **„Als Nächstes“** ganz oben auf der Startseite (die nächsten drei, am Handy zwei),
- auf der Seite der gewählten **Mannschaft / Abteilung** (und auf den Seiten darüber, z. B. Herren und Fußball).

**Neuer Termin:** *Termine* → *Neu*. Titel, Art „Termin“, Mannschaft/Bereich und Datum ausfüllen, Uhrzeit, Ort und Beschreibung sind freiwillig. Speichern – nach dem nächsten Bau (ein paar Minuten) steht er auf der Seite.

**Neues Spiel:** wie ein Termin, aber Art „Spiel“, dazu **Gegner** und **Heim oder auswärts**. Als Titel z. B. „Punktspiel“, „Testspiel“, „Pokal“ oder „Hallenturnier“. Die Felder „Nur bei Spielen“ bleiben bei normalen Terminen einfach leer.

**Ergebnis nachtragen:** das Spiel öffnen und **Tore Eintracht** und **Tore Gegner** eintragen (immer aus unserer Sicht – bei einem 1:3 auswärts also 1 und 3). Ist ein Spiel vorbei und noch ohne Ergebnis, steht auf der Mannschaftsseite „Ergebnis folgt“.

**Was wo erscheint:**

- **Frei verwaltete Mannschaften** (ohne fussball.de-Widget): Die Mannschaftsseite zeigt die ganze Saison (1. Juli bis 30. Juni) mit nächstem Spiel, Bilanz und allen Ergebnissen – alles aus diesen Einträgen.
- **Mannschaften mit fussball.de-Widget:** Über dem Widget stehen die nächsten Spiele (aus DFBnet, siehe unten) und Termine aus dem CMS. Ergebnisse und Tabelle zeigt das Widget.
- **Volleyball:** Die Punktspiele kommen automatisch von meinspielplan.de, auch in die Terminübersicht – bitte **nicht** zusätzlich eintragen. Eigene Termine (z. B. ein Turnier) unter Bereich „Volleyball“ erscheinen auf der Volleyballseite als „Weitere Termine“.

Vergangene Termine fallen beim nächtlichen Neubau automatisch aus der Übersicht. Ein Termin ändern oder absagen: Eintrag öffnen und ändern bzw. löschen.

## Alte Herren: Termine aus dem Mannschaftskalender

Die Alten Herren pflegen ihre Termine nur in ihrem **Nextcloud-Kalender**. Die Homepage liest ihn bei jedem Bau, also jede Nacht und nach jedem Speichern im CMS. Bitte dort eintragen und **nicht** zusätzlich im CMS.

| Titel im Kalender | Notiz (Beschreibung) | Auf der Homepage |
|---|---|---|
| `Spiel gg. SV Lahn`, Ort `Berssen` | `Ergebnis: 3:1` | Heimspiel gegen SV Lahn, 3:1 in Grün |
| `Spiel gg. SV Bokeloh`, Ort `Bokeloh` | `Ergebnis: 1:4` | Auswärtsspiel bei SV Bokeloh, 1:4 in Rot |
| `Testspiel gegen BW Lorup`, Ort `Berssen` | – | Heimspiel gegen BW Lorup, bezeichnet als „Testspiel“ |
| `Grillabend` | – | normaler Termin |
| `Training` | – | nur im Abo „Alte Herren inkl. Training“ |

- **Heim oder auswärts:** Das ergibt sich aus dem **Ort**: Steht dort „Berssen“ oder „Berßen“, ist es ein Heimspiel, bei jedem anderen Ort ein Auswärtsspiel. Ohne Ort steht nur „gegen …“. Soll etwas anderes gelten, ans Ende des Titels `(H)` oder `(A)` schreiben.
- **Ergebnis:** Eure Tore stehen immer vorn, auch auswärts. Sieg grün, Unentschieden schwarz, Niederlage rot. Fehlt es nach dem Spiel, steht dort „Ergebnis folgt“.
- **Torschützen:** in eine eigene Zeile der Notiz, immer gleich geschrieben, z. B. `Torschützen: Müller 2, Schulte`. Die Homepage zeigt sie nicht an; so lassen sie sich später auswerten.
- **Training:** Alles mit „Training“ im Titel gilt als Training (außer „Trainingslager“ und Spiele).
- **Turniere** (Titel mit „Turnier“ oder „Cup“) erscheinen als Termin ohne Ergebnis.
- **Was öffentlich wird:** Titel, Beginn, Ende, Ort und Ergebnis. Notizen und Teilnehmer nicht. Soll ein Eintrag gar nicht erscheinen, in Nextcloud die Sichtbarkeit auf **privat** oder **vertraulich** stellen.
- **Archiv:** Die Mannschaftsseite zeigt das laufende Kalenderjahr. Zum Jahreswechsel wandert das alte Jahr automatisch ins Archiv („Frühere Jahre“). Das Archiv kommt ebenfalls aus dem Kalender: **alte Einträge dort nicht löschen**. Nachträgliche Korrekturen wirken auch im Archiv.
- **Doppelt eingetragen?** Steht im CMS am selben Tag ein Termin (bzw. Spiel) der Alten Herren, gilt der aus dem CMS.

**Technik:** Die Adresse steht als Repository-Secret `AH_KALENDER_URL` in GitHub (*Settings → Secrets and variables → Actions*). Es ist der Abonnement-Link des freigegebenen Kalenders und endet auf `?export`. Ist der Kalender beim Bau nicht erreichbar, fehlen diese Termine bis zum nächsten erfolgreichen Bau; im Lauf unter *Actions* steht dann eine Warnung. Dort steht auch, wie viele Einträge pro Jahr gelesen wurden.

## Fußball-Spielplan aus DFBnet

Die Spiele unserer Fußballmannschaften kommen aus dem Spielplan-Export von DFBnet in die Terminübersicht, auf die Startseite und auf die Mannschaftsseiten.

**Wichtig:** Den Export aus DFBnet **nie direkt** im CMS hochladen. Er enthält Namen und Ausweisnummern der Schiedsrichter, und unser Website-Projekt auf GitHub ist öffentlich – alles, was hochgeladen wird, kann jeder sehen. Die Datei auch nicht in Excel bearbeiten (Excel beschädigt sie beim Speichern als CSV).

**So geht's (ca. 2 Minuten, z. B. jeden Montag oder nach Verlegungen):**

1. In DFBnet den Spielplan exportieren.
2. [eintracht-berssen.de/spielplan-vorbereiten/](https://eintracht-berssen.de/spielplan-vorbereiten/) öffnen und die Datei hineinziehen. Die Seite zeigt, wie viele Spiele welcher Mannschaft gefunden wurden. Die Datei verlässt dabei deinen Rechner nicht.
3. **Bereinigte Datei herunterladen.**
4. Im CMS unter **DFBnet-Spielplan** die Datei bei „Bereinigte Spielplan-Datei“ hochladen (ersetzt die alte) und speichern.

Nach dem nächsten Bau sind alle Spiele aktuell – verlegte Spiele haben das neue Datum, abgesetzte sind verschwunden. Hallenturniere erscheinen als ein Termin pro Mannschaft und Tag, die einzelnen Spiele stehen unter „Mehr Infos“.

**Zuordnung der Mannschaften:** Unter **DFBnet-Spielplan → Zuordnung der Mannschaften** steht, welcher DFBnet-Name zu welcher unserer Mannschaften gehört (z. B. „SG Berssen/Eisten-Hüven“ → 1. Herren). Bei Namen wie „JSG Südhümmling“, die für mehrere Altersklassen gelten, ist zusätzlich die Mannschaftsart angegeben (z. B. C-Junioren → C-Jugend). Ändert sich zur neuen Saison ein Name, hier anpassen. Die Vorbereitungs-Seite weist auf Namen mit „Berßen/Berssen“ hin, die keiner Mannschaft zugeordnet sind.

**Ein einzelnes Spiel ändern:** unter **Termine** einen Eintrag anlegen und bei **Spielkennung** die Kennung aus DFBnet eintragen (steht in der Vorschau der Vorbereitungs-Seite bzw. im Export). Dieser Eintrag ersetzt dann das importierte Spiel – z. B. für eine kurzfristige Verlegung oder um ein Ergebnis einzutragen.

**Wenn die Seite sich nicht aktualisiert:** Ist die hochgeladene Datei beschädigt oder enthält sie doch Schiedsrichter-Daten, bricht der Bau absichtlich ab und die Website bleibt auf dem alten Stand. Die Meldung steht auf GitHub unter *Actions*. Dann die Datei über die Vorbereitungs-Seite neu erzeugen und hochladen – und eine versehentlich hochgeladene Original-Datei im CMS löschen.

## Trainingszeiten, Mannschaftsfotos, Ansprechpartner

- **Abteilungen & Teams:** Für jede Mannschaft gibt es einen Eintrag. Dort kannst du Mannschaftsfoto, einen Untertitel (z. B. Liga oder Jahrgänge), Trainingszeiten und eine kurze Beschreibung pflegen. Das Mannschaftsfoto steht groß im Kopf der Seite (Querformat, mindestens 1600 Pixel breit). Kurze Trainingszeiten (höchstens drei Zeilen) erscheinen zusätzlich direkt unter dem Namen. Trainingszeiten und Ansprechpartner stehen auf der Seite rechts neben Spielen und Spielplan; fehlen die Trainingszeiten, erscheint dort ein „Lust mitzumachen?“-Hinweis. Bitte keine neuen Einträge anlegen – neue Mannschaften richtet die technische Betreuung ein.
- **Ansprechpartner:** Liste mit Gruppe, Name, Funktion, Telefon und E-Mail. Neue Person: unten auf **Add** klicken. Auf den Team-Seiten erscheinen automatisch die Trainer, deren Funktion den Teamnamen enthält (z. B. „Trainer D-Juniorinnen“). Optional kann pro Person ein **Foto** hinterlegt werden; es erscheint links in der Kachel (quadratische Fotos sehen am besten aus). Ohne Foto stehen dort wie bisher die Initialen.
- **Sportgelände:** Einleitung, Kennzahlen (z. B. „3 – Fußballplätze“) und die einzelnen Bereiche mit Foto, Beschreibung und Ausstattungsliste. Ein neuer Bereich wird unten mit **Add** angelegt; mit „Als Neu markieren“ bekommt er ein rotes Neu-Abzeichen. Optional bekommt ein Bereich einen **Link-Knopf** (Ziel und Beschriftung), z. B. bei der Turnhalle „Hallenzeiten ansehen“. Ohne Foto zeigt die Seite einen roten Platzhalter „Foto folgt“.
- **Mitglied werden:** Einleitung, Jahresbeiträge und die Schritte auf der Seite *Verein → Mitglied werden*. Die Anträge dort kommen aus *Downloads* (Kategorie „Mitgliedschaft“): Wird dort ein PDF ausgetauscht, ist es auch hier neu. Ändern sich die Beiträge, bitte Seite **und** Antrag anpassen.
- **Partner und Facebook:** Partner mit Name, Logo und Website. Sobald mindestens ein Partner eingetragen ist, erscheint auf der Startseite über dem Fußbereich die Leiste „Unsere Partner“. Ist die Adresse der Facebook-Seite eingetragen, steht im Fußbereich ein Link dorthin.
- **Downloads:** Liste der Dokumente auf der Seite *Verein → Downloads*.
  - *Neues Dokument:* unten auf **Add**, Titel und Kategorie eintragen (Einträge mit gleicher Kategorie stehen zusammen, z. B. „Protokolle“), bei **Datei hochladen** das PDF auswählen – oder statt einer Datei einen **Link** zu einer externen Datei eintragen (muss mit `https://` beginnen, sonst wird der Eintrag nicht angezeigt). Speichern.
  - *Dokument ersetzen* (z. B. neuer Aufnahmeantrag): den Eintrag öffnen, bei **Datei hochladen** die neue Datei wählen, speichern. Der Download-Link zeigt dann automatisch auf die neue Datei. Am besten der neuen Datei einen eigenen Namen geben (z. B. `aufnahmeantrag-2027.pdf`), dann bekommt niemand eine alte Fassung aus dem Browser-Zwischenspeicher.
  - *Dokument entfernen:* den Eintrag in der Liste löschen und speichern. Die alte Datei bleibt im Medienordner liegen und kann dort bei Bedarf gelöscht werden.
- **Belegungsplan:** drei Bereiche – *Fußballplätze*, *Tennisplätze* und *Turnhalle*. Jede Zeit ist ein Eintrag mit Wochentag, Von/Bis (z. B. `17:30`), Mannschaft/Gruppe und Platz (optional, z. B. „Platz 1“) bzw. Verein. Die Seite sortiert automatisch nach Tag und Uhrzeit und färbt ein (Fußball/Tennis: Kinder & Jugend grün, Herren/Damen blau; Halle: je Verein). Der Tennis-Plan erscheint zusätzlich auf der Tennis-Seite direkt unter der Beschreibung. Zum Ändern einfach den Eintrag anpassen, neue Zeiten mit **Add** anlegen, wegfallende löschen. Saison, Einleitung und Hinweise (z. B. Hallenregeln, Schlüsselverantwortliche) stehen oben im jeweiligen Bereich. In Einleitung und Hinweisen erzeugen `<br>` oder ein Enter einen **Zeilenumbruch**, Internet-Adressen werden automatisch klickbar; sonstiges HTML wird als Text angezeigt.
  - *PDFs:* Bei jedem Speichern erzeugt die Seite die drei Belegungspläne automatisch neu als PDF (A4 quer). Sie stehen auf der Belegungsplan-Seite und unter *Downloads → Belegungspläne*. Für Google Drive das neue PDF herunterladen und in Drive bei der bestehenden Datei über **Rechtsklick → Dateiinformationen → Versionen verwalten → Neue Version hochladen** ersetzen – so bleibt der Drive-Link gleich.
- **Fotoalben:** Neues Album anlegen, Titel und Jahr eintragen, Bilder hochladen. Optional gibt es pro Album eine **Beschreibung** (ein paar Sätze zum Anlass); sie steht über den Fotos und gekürzt in der Albenübersicht.

## Viele Fotos auf einmal in ein Album hochladen

Jedes Fotoalbum zeigt automatisch **alle Bilder aus seinem Ordner** `public/images/galerien/<album>/` (sortiert nach Dateiname, also am besten durchnummeriert: `001-…jpg`, `002-…jpg`). So geht's:

1. **Album anlegen** (falls neu): in der Eingabemaske unter *Fotoalben* mit Titel, Jahr und optional Beschreibung – Bilder dort leer lassen. Der Ordnername ist der Dateiname des Albums, z. B. `2026-legendenspiel`.
2. Auf GitHub das Repository öffnen → Ordner `public/images/galerien/` → Album-Ordner öffnen (bei neuen Alben: **Add file → Upload files** und den Ordnernamen in den Pfad schreiben).
3. **Add file → Upload files**, Fotos per Drag & Drop hineinziehen (bis zu 100 Dateien pro Durchgang, je max. 25 MB) → unten **Commit changes**.
4. Nach ca. 3–5 Minuten ist das Album online. Zu große Fotos werden beim Veröffentlichen automatisch auf 1600 Pixel Breite verkleinert.

**Für scharfe Fotos:** Bitte Fotos mit **guter JPEG-Qualität (85–95 %)** hochladen, idealerweise auf ca. **2000–2500 Pixel** lange Seite verkleinert (z. B. Lightroom-Export „Lange Kante 2500 px, Qualität 90“). Nicht die stark komprimierten „Web“-Exporte nehmen – die erzeugen fleckige Farbflächen, die man nicht mehr reparieren kann. Volle Kameradateien (10+ MB) bitte vorher verkleinern, sonst wird das Repository unnötig groß.

**Fotos löschen:** im Album-Ordner auf GitHub die Datei öffnen → Menü (⋯) → **Delete file**.

## Wenn etwas nicht klappt

- Beitrag erscheint nach 5 Minuten nicht? Die Seite neu laden (Strg + F5 bzw. am Handy herunterziehen).
- Formatierung verschwunden? Aus Sicherheitsgründen entfernt die Seite beim Veröffentlichen Skripte, Inline-Styles (`style="…"`), iframes und Links mit `javascript:`. Normale Formatierung (fett, Listen, Tabellen, Bilder, Links) bleibt erhalten. Videos nur von YouTube werden über den Platzhalter mit „Inhalt laden“ eingebunden (Karten von Google Maps werden aus Datenschutzgründen nicht eingebettet – stattdessen einen normalen Link setzen).
- Fehlermeldung beim Speichern? Nicht schlimm – es geht nichts kaputt. Bitte einen Screenshot an die technische Betreuung schicken.
- Ein falscher Beitrag ist online? Einfach ändern oder löschen; nach 2 Minuten ist die Seite aktualisiert. Alle früheren Fassungen bleiben gespeichert und können wiederhergestellt werden.
