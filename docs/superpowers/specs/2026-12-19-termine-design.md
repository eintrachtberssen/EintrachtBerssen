# Termine – Design

Stand: 19.12.2026 · abgestimmt mit der Redaktion im Chat

## Wozu

Mitglieder, Eltern und Zuschauer sollen an **einer** Stelle sehen, was als Nächstes ansteht – Spiele,
Turniere und Vereinstermine aller Abteilungen –, ohne fussball.de, meinspielplan.de und die Beiträge
einzeln abzusuchen. Die Redaktion pflegt Termine im gewohnten Pages CMS, so wie Beiträge.

## Ziele

- Neuer CMS-Bereich **„Termine“**: Termine und Spiele von Hand anlegen, bei Spielen auch das Ergebnis.
- **Frei verwaltete Mannschaften** (ohne fussball.de/meinspielplan.de) werden komplett darüber gepflegt –
  ihre Mannschaftsseite zeigt die Saison mit Ergebnissen und Bilanz.
- **Terminübersicht** `/verein/termine/` mit allen anstehenden Terminen, nach Monaten, mit Filter.
- **Startseite**: Kasten „Nächste Termine“.
- **Volleyball**: Spiele kommen weiter automatisch von meinspielplan.de und erscheinen zusätzlich in der
  Terminübersicht; die Volleyballseite bleibt (Saison + Ergebnisse + Tabelle) und zeigt dazu eigene Termine.
- **Fußballmannschaften mit fussball.de-Widget**: Widget bleibt (Ergebnisse/Tabelle dort), darüber die
  nächsten Spiele/Termine der Mannschaft aus dem CMS.

## Nicht-Ziele

- **Kein automatisches Auslesen von fussball.de.** Geprüft am 19.12.2026: Abruf geht, aber Namen, Daten
  und Ergebnisse sind per wechselnder Spezialschrift verschleiert – absichtlicher Schutz. Wird nicht umgangen.
- Kein Kalender-Abo (iCal) – kann später kommen.
- Keine Anzeige vergangener Termine in der Übersicht (Ergebnisse stehen auf den Mannschaftsseiten).

## Anti-Ziele

- Doppelte Pflege: Volleyballspiele dürfen nicht zusätzlich im CMS eingetragen werden müssen.
- Ein kaputter externer Abruf darf den Bau nicht abbrechen oder die Seite leer machen (wie bei meinspielplan).
- Kein neues Tracking, keine Cookies, kein Inline-Skript (CSP).

## Ansätze

1. **CMS-Einträge + beim Bauen zusammenführen (gewählt).** Termine sind Markdown-Dateien wie Beiträge;
   automatische Quellen (meinspielplan) werden beim täglichen Neubau dazugemischt, nicht ins CMS geschrieben.
   Einfach, nichts doppelt, Ergebnisse immer frisch von der Quelle.
2. Automatische Spiele als Dateien ins Repo schreiben (Bot-Commit). Im CMS sichtbar/änderbar, aber
   Konflikte zwischen Bot und Redaktion, viele Commits. Verworfen für Volleyball; **für den DFBnet-Import
   (Phase 2) aber genau so gedacht**, weil es dort keine laufende Quelle gibt.
3. fussball.de-Schrift entschlüsseln. Verworfen (Schutz umgehen, bricht jederzeit).

## Datenmodell (CMS-Collection `termine`)

Pfad `src/content/termine/`, Dateiname `{year}-{month}-{day}-{primary}.md`, Liste nach Datum absteigend.

| Feld | Typ | Pflicht | Hinweis |
|---|---|---|---|
| `title` | string | ja | z. B. „Generalversammlung“, bei Spielen „Punktspiel“, „Testspiel“, „Hallenturnier“ |
| `art` | select `Termin`/`Spiel` | ja, Standard Termin | |
| `bereich` | select aus `TAGS` (ohne Nachruf/Sponsoren) | ja | Mannschaft oder Abteilung, bestimmt Seite + Filter |
| `date` | date | ja | |
| `time` | string | nein | `HH:MM`; leer = ganztägig/unbekannt |
| `ort` | string | nein | |
| `gegner` | string | nur Spiel | |
| `heim` | select `Heim`/`Auswärts` | nur Spiel | |
| `toreWir`, `toreGegner` | number | nein | Ergebnis aus unserer Sicht; beide gesetzt = Ergebnis |
| `body` | rich-text | nein | Beschreibung |

Pages CMS kann Felder nicht bedingt ein-/ausblenden: Spiel-Felder stehen immer da und bleiben bei Terminen leer.
Fehlerhafte Kombinationen (Spiel ohne Gegner) werden beim Bau toleriert: angezeigt wird dann der Titel.

## Zusammenführen (reine Funktionen, `src/lib/termine.ts`, mit Tests)

Einheitlicher Typ `Event { date, time?, title, bereich, kind: 'termin'|'spiel', opponent?, home?, result?,
place?, source: 'cms'|'meinspielplan', body? }`.

- Volleyball-Spiele aus `loadPlan()` (bereits gecacht) → `Event` mit `bereich: 'Volleyball'`, Ergebnis in Sätzen.
- Dubletten: gleicher Bereich + Datum + Gegner → CMS-Eintrag gewinnt (falls doch jemand eins einträgt).
- „Heute“ in Europe/Berlin (wie `MeinSpielplan.astro`); anstehend = Datum ≥ heute.
- Saison = 1. Juli bis 30. Juni (für Saisonliste und Bilanz).
- Bilanz: Spiele mit Ergebnis → Siege/Remis/Niederlagen, Tore, Heim/Auswärts.

## Seiten

- **`/verein/termine/`** (Bild 1): Monatsgruppen, Zeile = Datum/Wochentag/Uhrzeit, Bereich-Chip,
  Heim/Auswärts-Chip, „gegen/bei Gegner“ bzw. Titel, Ort · Titel. Nächster Termin hervorgehoben.
  Filter-Knöpfe Alle / Verein / Fußball / Volleyball / Tennis / weitere vorhandene Abteilungen / „Nur Heimspiele“;
  Filter in `public/js/site.js` (ohne JS: alles sichtbar). Leerer Zustand freundlich.
  Menüeintrag „Termine“ unter Verein + Kachel auf `/verein/`.
- **Startseite**: Abschnitt „Nächste Termine“ (5 Einträge) nach „Aktuelles“, Link zur Übersicht; fehlt, wenn nichts ansteht.
- **Mannschafts-/Abteilungsseiten** (`SectionView`), Einträge mit `bereich` ∈ `allTags(section)`:
  - mit meinspielplan (Volleyball): bestehende Ansicht; darunter „Weitere Termine“ (anstehende CMS-Einträge).
  - mit fussball.de-Widget: „Nächste Spiele & Termine“ (anstehend, max. 6) über dem Widget.
  - sonst, wenn CMS-Spiele der Saison existieren (Bild 2): „Spiele & Termine“ mit Nächstes-Spiel-Karte,
    Bilanz-Kacheln, Saisonliste inkl. Ergebnissen („Ergebnis folgt“ bei vergangenem Spiel ohne Ergebnis).
  - Übergeordnete Seiten (Fußball, Herren …): nur anstehende Einträge (max. 6) mit Bereich-Chip.
  - Nichts anstehend/keine Saison: Abschnitt entfällt.

Darstellung lehnt sich an `MeinSpielplan.astro` an (gleiche Zeilen-Optik, Farben aus `global.css`).

## Redaktion

`docs/redaktion.md` bekommt einen Abschnitt „Termine“ (anlegen, Ergebnis nachtragen, was automatisch kommt).

## Phase 2 – DFBnet-Import (wenn Beispieldatei da ist)

Redaktion lädt Spielplan-Export aus DFBnet hoch → Skript/Workflow legt je Spiel eine Termin-Datei an
(mit Kennung des Spiels), erneuter Upload aktualisiert statt zu verdoppeln. Format offen, daher eigenes Design.

## Offen / Entscheidung der Redaktion

- Optional: Häkchen „fussball.de-Inhalte künftig immer laden“ (Speicherung nur im Browser, Widerruf-Knopf,
  ein Satz in der Datenschutzerklärung). Nicht Teil dieses Umfangs, bis die Redaktion zustimmt.

## Dem Bauenden überlassen

Feinlayout, Texte der Leerzustände, Farbwahl der Bereich-Chips, Komponentenschnitt.
