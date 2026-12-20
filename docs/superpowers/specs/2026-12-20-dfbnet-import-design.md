# DFBnet-Spielplan – Design (Phase 2 der Termine)

Stand: 20.12.2026 · abgestimmt mit der Redaktion im Chat

## Wozu
Fußballspiele unserer Mannschaften sollen in Terminübersicht, Startseite und auf den Mannschaftsseiten
erscheinen, ohne jedes Spiel von Hand einzutragen. Quelle ist der Spielplan-Export aus DFBnet.

## Rahmen
- Das Website-Repo ist **öffentlich**. Der DFBnet-Export enthält Schiedsrichter-Namen und Ausweisnummern
  (auch fremder Spiele) → die Rohdatei darf **nie** ins Repo.
- Handbearbeitung in Excel als CSV hat in Tests Daten zerstört (Kommas in Spielstätten, abgeschnittene Spalten).

## Ansätze
1. **Vorbereitungs-Seite + Einlesen beim Bau (gewählt).** `/spielplan-vorbereiten/` liest die unveränderte
   Exportdatei nur im Browser, behält unsere Spiele und die nötigen Spalten und bietet eine saubere Datei zum
   Download. Diese wird im CMS („DFBnet-Spielplan“) hochgeladen und beim täglichen Bau eingelesen.
2. Spiele per GitHub-Automatik als einzelne Termin-Dateien schreiben – verworfen (Schreibrechte im Workflow,
   Konflikte mit der Redaktion).
3. Rohdatei hochladen und erst beim Bau filtern – verworfen (Rohdatei wäre öffentlich).

## Verhalten
- Zuordnung Name (+ optional Mannschaftsart) → Mannschaft als Liste im CMS, vorausgefüllt:
  SG Berssen/Eisten-Hüven → 1. Herren · SG Berßen/Eisten-Hüven 9er 2 → 2. Herren ·
  SpG Berßen/Eisten-Hüven/Lähden/Stavern 1 → 1. Damen · … II (9er) → 2. Damen ·
  JSG Südhümmling + Altersklasse → Jugend/Juniorinnen · SV Lahn nur mit E-Juniorinnen → E-Juniorinnen.
  Nicht zugeordnete Namen (z. B. SG Eisten-Hüven/Berßen) und fremde Spiele werden weggelassen.
- Spiel: Titel aus Typ (Meisterschaft → Punktspiel (+ Spieltag), Freundschaftsspiel → Testspiel, Pokal → Pokalspiel),
  Gegner, Heim/Auswärts, Ort = Spielstätte + Ort.
- Hallenturniere: pro Mannschaft und Tag **ein** Termin (früheste Uhrzeit, Gegnerliste in der Beschreibung).
- Neue Datei hochladen ersetzt den Stand komplett (Verlegungen, Absagen).
- Einzelnes Spiel überschreiben: Termin im CMS mit derselben **Spielkennung** (führende Nullen egal).
- Vergangene DFBnet-Spiele ohne Ergebnis zeigen **kein** „Ergebnis folgt“ (Ergebnisse stehen im Widget).
- Sicherung beim Bau: enthält die hochgeladene Datei Schiedsrichter-Daten oder Zeilen mit falscher
  Spaltenzahl, bricht der Bau mit einer klaren Meldung ab (Website bleibt auf dem alten Stand).
- Lesbar: Original-Export (UTF-16, Tabs), bereinigte Datei, Excel „Unicode-Text“; Trennzeichen Tab/Semikolon/Komma
  mit Anführungszeichen.

## Nicht-Ziele
Ergebnisse aus DFBnet, Tabellen, automatischer Abruf aus DFBnet.
