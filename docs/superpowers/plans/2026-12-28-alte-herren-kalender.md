# Kalender der Alten Herren – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Termine, Ergebnisse, Archiv und Abos der Alten Herren kommen beim Bau aus deren Nextcloud-Kalender.

**Architecture:** `src/lib/teamkalender.ts` lädt und liest die Kalenderdatei und liefert den vorhandenen Typ `Event`. `getEvents()` mischt alles außer Training dazu; Training gibt es nur über `getTrainings()`, damit es nirgends versehentlich erscheint. Mannschaftsseite (Modus `year`) und Archiv zeigen dieselben Daten nach Kalenderjahr.

**Tech Stack:** Astro 7, Vitest, ical.js 2

**Spec:** `docs/superpowers/specs/2026-12-28-alte-herren-kalender-design.md`

## Global Constraints
- Adresse, Notizen und Teilnehmer nie in `dist/` oder ins Protokoll; Fehlermeldungen ohne Adresse und Hostnamen.
- `AH_KALENDER_URL` nur im Schritt `npm run build`. Fehlt es (lokal, Dependabot), baut die Seite wie bisher.
- „Heute“ und alle Uhrzeiten in `Europe/Berlin`. Keine Inline-Skripte (CSP). Texte auf Deutsch, Du-Ansprache.

## Review Focus
- 28.12.: Termin am 15.1. des neuen Jahres bleibt auf der Mannschaftsseite sichtbar (Task 3).
- Uhrzeit in UTC, mit Zeitzone oder ohne: überall deutsche Zeit, auch bei Serien über die Zeitumstellung (Task 1).
- Einzelner Serientermin verlegt oder abgesagt: nur die Ausnahme gilt (Task 1).
- Server antwortet mit Anmeldeseite (HTML, Status 200): wie „nicht erreichbar“ (Task 1).
- Ein kaputter Eintrag: nur dieser fehlt, nicht der ganze Kalender (Task 1).

### Task 1: Kalender laden und lesen
**Files:** Create `src/lib/teamkalender.ts`, `tests/teamkalender.test.ts`; Modify `src/lib/termine.ts` (Typ `Event`), `package.json`

**Interfaces – Produces:**
- `Event`: `source` zusätzlich `'kalender'`, neu `end?: string` (`YYYY-MM-DDTHH:MM`, ganztägig `YYYY-MM-DD` exklusiv)
- `normalizeKalenderUrl(input?: string): string | undefined`
- `parseEintrag(title: string, notes: string): { kind; title; opponent?; home?; result?; training: boolean }`
- `parseKalender(ics: string, bereich: Bereich, now?: Date): { events: Event[]; trainings: Event[] }`
- `loadKalender(input, bereich, opts?): Promise<{ events; trainings }>` – wirft nie, bei Fehler leer

- [ ] Tests zu jeder Zeile der Regeltabelle und den Punkten unter „Review Focus“, dann umsetzen, Tests grün, Commit

### Task 2: Einmischen und Abos
**Files:** Modify `src/lib/termine.ts` (`mergeEvents`, `yearOf`), `src/lib/content.ts`, `src/lib/kalender.ts`, `src/pages/kalender/[feed].{ics,xml}.ts`, `.github/workflows/deploy.yml`; Tests in `tests/termine.test.ts`, `tests/kalender.test.ts`

**Interfaces – Produces:** `getTrainings(): Promise<Event[]>`; `Feed.training?: boolean`; Feed-Slug `alte-herren-training`; `aboSlugs(slug: string): string[]`

- [ ] Tests: CMS ersetzt nur gleiche Art am selben Tag · `aboSlugs('alte-herren')` = beide, sonst nur der eigene · `toIcs` nutzt `end`; dann umsetzen, Commit

### Task 3: Mannschaftsseite nach Kalenderjahr
**Files:** Modify `src/components/{TeamGames,SectionView,EventList}.astro`, `src/pages/sport/[...path].astro`; Test `tests/teamgames.test.ts`

**Interfaces – Produces:** `TeamGamesMode` zusätzlich `'year'`; Prop `archiv?: string` (Adresse des Archivs)

- [ ] Tests: „Jahr 2026“ statt „Saison“, „Ausblick 2027“, Bilanz nur aus dem laufenden Jahr, beide Abos auch ohne Termine, Archiv-Link nur mit `archiv`; dann umsetzen, Commit

### Task 4: Archiv und Anleitung
**Files:** Create `src/components/JahresArchiv.astro`, `src/pages/sport/fussball/herren/alte-herren/archiv.astro`; Modify `docs/redaktion.md`; Test `tests/teamgames.test.ts`

- [ ] Tests: Jahre absteigend, nur das neueste offen, Bilanz je Jahr, Leerzustand; dann umsetzen, Commit

### Task 5: Gesamtprobe
- [ ] `npm test`, `npx astro check`, Bau gegen einen lokalen https-Kalender, `node scripts/check-site.mjs`, `npm run smoke`
- [ ] `grep` in `dist/` und im Protokoll: weder Adresse noch Notizen noch Torschützen
- [ ] Bau ohne Secret und mit nicht erreichbarem Kalender läuft durch
