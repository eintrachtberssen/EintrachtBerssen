import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalizePlanUrl, parsePlan, teamMatches } from '../src/lib/meinspielplan';

const fixture = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8');
const plan = parsePlan('https://www.meinspielplan.de/plan/zsPkN2', fixture('meinspielplan-uebersicht.html'), fixture('meinspielplan-tabelle.html'));

describe('meinspielplan', () => {
  it('accepts only plan URLs from meinspielplan.de', () => {
    expect(normalizePlanUrl(' https://www.meinspielplan.de/plan/zsPkN2?a=table ')).toBe('https://www.meinspielplan.de/plan/zsPkN2');
    expect(normalizePlanUrl('https://meinspielplan.de/plan/zsPkN2/')).toBe('https://www.meinspielplan.de/plan/zsPkN2');
    expect(normalizePlanUrl('http://www.meinspielplan.de/plan/zsPkN2')).toBeUndefined();
    expect(normalizePlanUrl('https://evil.example/plan/zsPkN2')).toBeUndefined();
    expect(normalizePlanUrl('')).toBeUndefined();
  });

  it('reads title and last update', () => {
    expect(plan.title).toBe('Volleyball Hobby-Liga 2026/2027');
    expect(plan.updated).toBe('09.12.2026, 12:43 Uhr');
  });

  it('reads all matches with results', () => {
    expect(plan.matches).toHaveLength(66);
    const m = plan.matches.find((x) => x.nr === 4)!;
    expect(m).toMatchObject({
      date: '2026-12-08', time: '20:00', home: 'Berßen', away: 'Neuscharrel',
      venue: 'Schulstraße 8, 49777 Klein Berßen',
      sets: [[25, 11], [25, 10], [29, 27]], points: [79, 48], result: [3, 0],
      note: 'Vom 17.11. auf den 08.12. verschoben',
    });
    const open = plan.matches.find((x) => x.nr === 11)!;
    expect(open.result).toBeUndefined();
    expect(open.sets).toEqual([]);
  });

  it('lists the matches of one team in date order', () => {
    const ms = teamMatches(plan, 'Berßen');
    expect(ms).toHaveLength(11);
    expect(ms.map((m) => m.date)).toEqual([...ms.map((m) => m.date)].sort());
    expect(ms[2]).toMatchObject({ date: '2027-01-26', home: 'Berßen', away: 'Esterwegen', venue: 'Schulstraße 8, 49777 Klein Berßen' });
    expect(plan.matches.every((m) => m.venue)).toBe(true);
  });

  it('reads the full table', () => {
    expect(plan.table).toHaveLength(12);
    expect(plan.table[0]).toEqual({ rank: 1, team: 'Esterwegen', played: 2, won: 2, lost: 0, sets: [6, 1], balls: [176, 137], points: 6 });
    expect(plan.table.find((r) => r.team === 'Berßen')).toMatchObject({ rank: 3, points: 3, sets: [3, 0] });
    expect(plan.table.map((r) => r.team)).toContain('Spahnharrenstätte');
  });
});
