# Kalender der Alten Herren – Design

Stand: 28.12.2026 · abgestimmt mit der Redaktion im Chat

## Wozu
Die Alten Herren organisieren sich selbst (nicht über DFBnet) und pflegen ihre Termine in einem Nextcloud-Kalender.
Diese eine Stelle soll reichen: Homepage, Ergebnisse, Archiv und Abos kommen aus dem Kalender.

## Ziele
- Der Kalender (Actions-Secret `AH_KALENDER_URL`) wird bei jedem Bau gelesen, also nachts und nach jedem Speichern im CMS.
- Alles außer Training erscheint wie andere Termine: Terminübersicht, Startseite, Mannschafts- und Oberseiten, Abos.
- Zusätzliches Abo „Alte Herren inkl. Training“ auf der Mannschaftsseite.
- Mannschaftsseite zeigt das **Kalenderjahr** (nicht die Saison Juli–Juni) mit Ergebnissen und Bilanz.
- Archiv `/sport/fussball/herren/alte-herren/archiv/` mit allen früheren Jahren, ohne Training.

## Nicht-Ziele
- Torschützen auswerten oder anzeigen. Sie stehen einheitlich in der Notiz und lassen sich später auswerten.
- Andere Mannschaften über einen Kalender anbinden.

## Rahmen
- Repo, Bau-Protokoll und Website sind öffentlich: Kalender-Adresse, Notizen und Teilnehmer dürfen nirgends auftauchen.
  Übernommen werden nur Titel, Beginn, Ende, Ort und das Ergebnis. Im Protokoll stehen nur Anzahlen.
- Das Secret bekommt nur der Bau-Schritt, nicht `npm ci` oder die Tests.
- Ein kaputter Abruf bricht den Bau nicht ab.

## Regeln
| Kalender | Homepage |
|---|---|
| Titel endet auf `(H)` / `(A)` | Spiel, Heim/Auswärts, Gegner = Rest des Titels |
| `Spiel gg. X`, `… gegen X`, `… bei X` | Spiel gegen/bei X (auch mit Art davor: „Testspiel gegen X“) |
| Ort des Spiels | ohne `(H)`/`(A)`: Berssen/Berßen = Heim, anderer Ort = auswärts (so pflegt die Mannschaft ihren Kalender) |
| Notiz `Ergebnis: 3:1` | Ergebnis, eigene Tore immer zuerst; macht aus dem Eintrag ein Spiel |
| Turnier/Cup im Titel | immer Termin, nie „gegen …“ |
| „Training“ im Titel, kein Spiel, nicht „Trainingslager“ | nur im Abo inkl. Training |
| `privat`, `vertraulich`, abgesagt, ohne Titel | wird ausgelassen |

- Sieg grün, Unentschieden schwarz, Niederlage rot (gilt für alle Mannschaften; Remis war dunkelgrau).
- Serientermine samt Ausnahmen werden bis 12 Monate im Voraus aufgelöst.
- CMS-Eintrag der Alten Herren am selben Tag und von derselben Art (Termin/Spiel) ersetzt den Kalendereintrag.
- Im Dezember stehen Termine des neuen Jahres unter dem laufenden Jahr als „Ausblick“, damit nichts verloren geht.
- Archiv: ein aufklappbarer Block je Jahr mit Bilanz, das neueste ist offen. Die Seite gibt es immer (kein toter Link),
  den Link darauf nur, wenn es frühere Jahre gibt.
- Kalender nicht erreichbar: drei Versuche, dann Bau ohne diese Termine und eine Warnung im Actions-Lauf.

## Ansätze für das Archiv
1. **Direkt aus dem Kalender (gewählt).** Eine Stelle, Korrekturen wirken auch nachträglich. Der Nextcloud-Export liefert
   alle Einträge ohne Zeitgrenze (`?export`, sabre/dav `ICSExportPlugin`). Gelöschte Einträge fehlen auch im Archiv.
2. Jahre fest im Repo speichern. Unabhängig vom Kalender, braucht aber Schreibrechte im Workflow, und alles bliebe dauerhaft
   öffentlich. Später weiterhin möglich.

## Dem Bauenden überlassen
Komponentenschnitt, Texte der Leerzustände. Kalenderformat liest `ical.js` (Mozilla, ohne Abhängigkeiten): Serien, Ausnahmen
und Zeitzonen selbst zu lesen wäre fehleranfälliger.
