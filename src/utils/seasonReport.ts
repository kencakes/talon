import { format, parseISO } from 'date-fns';
import {
  summarize,
  huntingStats,
  foodBreakdown,
  type StatsData,
} from '../services/statisticsService';
import { performanceStats } from './performanceStats';
const date = (d: string) => format(parseISO(d), 'd MMM yyyy');
const g = (n: number | null) =>
  n === null ? '—' : Number(n.toFixed(1)) + ' g';
type Section = { title: string; rows: [string, string][] };
const amount = (a?: { grams: number; pieces: number }) =>
  !a
    ? '—'
    : a.pieces
      ? (a.grams ? g(a.grams) + ' + ' : '') +
        Number(a.pieces.toFixed(2)) +
        (a.pieces === 1 ? ' piece' : ' pieces')
      : g(a.grams);

export function buildReport(
  data: StatsData,
  selected: number | null,
  start: string,
  end: string,
) {
  const { profiles } = summarize(data, selected);
  const groups = profiles.map((p) => [p]);
  if (profiles.length > 1) groups.unshift(profiles);
  const pages = groups.map((group) => {
    const ids = group.map((p) => p.bird.id);
    const solo = group.length === 1 ? group[0] : null;
    const h = huntingStats(data.catches, ids);
    const f = foodBreakdown(data.food.filter((r) => ids.includes(r.birdId)));
    const sections: Section[] = [
      {
        title: 'Hunting highlights',
        rows: [
          ['Kills', String(h.total)],
          ['Shared kills', String(h.shared)],
          ['Days with kills', String(h.dayCount)],
          [
            'Best day',
            h.best
              ? date(h.best[0]) +
                ' · ' +
                h.best[1] +
                (h.ties > 1 ? ' (latest of ' + h.ties + ' tied days)' : '')
              : '—',
          ],
          ['Most caught', h.top.join(', ') || '—'],
        ],
      },
    ];
    if (solo) {
      const perf = performanceStats(solo.bird.id, solo.series, data.catches);
      sections.push({
        title: 'Weight',
        rows: [
          ['Days weighed', String(solo.series.length)],
          ['Daily average', g(solo.mean)],
          [
            'Lowest / highest',
            solo.min === null ? '—' : g(solo.min) + ' / ' + g(solo.max),
          ],
          ['Change from first to last', g(solo.change)],
          [
            'Average on days with kills',
            g(perf.average) + ' (' + perf.days.length + ' matched)',
          ],
        ],
      });
    }
    const food: Section = {
      title: 'Feeding',
      rows: [
        ['Recorded total', f.days.size ? amount(f.total) : '—'],
        ['Provided', amount(f.sources.get('provided'))],
        ['Caught and eaten', amount(f.sources.get('caught'))],
      ],
    };
    if (solo)
      food.rows.push([
        'Daily average',
        g(f.average) + ' (' + f.count + ' fully weighed days)',
      ]);
    sections.push(food);
    if (h.total) {
      sections.push(
        {
          title: 'Quarry',
          rows: h.ranked.map(([name, n]) => [name, String(n)]),
        },
        {
          title: 'Months with kills',
          rows: [...h.months]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([m, n]) => [
              format(parseISO(m + '-01'), 'MMMM yyyy'),
              String(n),
            ]),
        },
      );
    }
    return {
      name: solo
        ? solo.bird.name
        : 'Combined · ' + group.map((p) => p.bird.name).join(' & '),
      sections,
      note: solo
        ? 'Weights use the last reading each day. Food averages include recorded zero days and exclude days with unweighed pieces.'
        : 'Shared kills count once here and on each participating bird’s page.',
    };
  });
  return { period: date(start) + ' – ' + date(end), pages };
}
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function reportHTML(report: ReturnType<typeof buildReport>) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
@page{size:A4;margin:14mm}body{margin:0;color:#173c31;font:10pt Arial,sans-serif}article+article{break-before:page;page-break-before:always}header{border-top:4px solid #224936;padding-top:12px;letter-spacing:2px;font-size:9pt;font-weight:bold}h1{font: bold 26pt Georgia,serif;margin:12px 0 4px}h2{font-size:11pt;color:#884422;margin:17px 0 4px;break-after:avoid}div{border-bottom:1px solid #dfe6de;padding:5px 0;display:flex;justify-content:space-between;gap:14px;break-inside:avoid}b{text-align:right}p{color:#53665c;font-size:9pt;line-height:1.5}body{overflow-wrap:anywhere}
</style></head><body>${report.pages.map((p) => `<article><header>TALON &nbsp; / &nbsp; SEASON REPORT</header><h1>${esc(p.name)}</h1>${esc(report.period)}${p.sections.map((s) => `<h2>${esc(s.title)}</h2>${s.rows.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}`).join('')}<p>${esc(p.note)}</p></article>`).join('')}</body></html>`;
}
