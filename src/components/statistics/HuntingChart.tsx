import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  format,
  parseISO,
  subMonths,
  differenceInCalendarMonths,
} from 'date-fns';
import {
  huntingStats,
  type StatsData,
  type summarize,
} from '../../services/statisticsService';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';
type Props = {
  rows: StatsData['catches'];
  profiles: ReturnType<typeof summarize>['profiles'];
  color: (id: number) => string;
  start: string | null;
  end: string;
};
export default function HuntingChart({
  rows,
  profiles,
  color,
  start,
  end,
}: Props) {
  const { colors: c } = useTheme();
  const [page, setPage] = useState(0);
  const s = huntingStats(
    rows,
    profiles.map((p) => p.bird.id),
  );
  const muted = {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: c.textSecondary,
  };
  const bold = { fontFamily: fonts.semiBold, fontSize: 15, color: c.text };
  if (!s.total)
    return <Text style={muted}>No kills recorded in this period.</Text>;
  const first = start ?? [...s.months.keys()].sort()[0] + '-01';
  const count = differenceInCalendarMonths(parseISO(end), parseISO(first)) + 1;
  const offset = Math.min(page, Math.floor((count - 1) / 6)) * 6;
  const months = Array.from({ length: Math.min(count - offset, 6) }, (_, i) =>
    subMonths(parseISO(end), offset + i),
  );
  const peak = [...s.months.values()].reduce((a, b) => Math.max(a, b), 1);
  const line = (label: string, value: string, tone = c.text) => (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 6,
        flexWrap: 'wrap',
      }}
    >
      <Text style={{ ...bold, color: tone }}>{label}</Text>
      <Text style={bold}>{value}</Text>
    </View>
  );
  const bar = (
    label: string,
    n: number,
    max: number,
    tone: string,
    percent = false,
  ) => (
    <View key={label} style={{ gap: 5 }}>
      {line(
        label,
        percent
          ? n + ' · ' + Number(((100 * n) / max).toFixed(1)) + '%'
          : String(n),
      )}
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.border }}>
        <View
          style={{
            height: 8,
            borderRadius: 4,
            width: `${(100 * n) / max}%`,
            backgroundColor: tone,
          }}
        />
      </View>
    </View>
  );
  const nav = (label: string, delta: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => setPage(offset / 6 + delta)}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        opacity: disabled ? 0.35 : 1,
      }}
    >
      <Text style={{ ...bold, color: c.primary }}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 12 }}>
      {line('Total kills', String(s.total))}
      {line('Shared kills', String(s.shared))}
      {line('Days with kills', String(s.dayCount))}
      {line(
        'Best day',
        format(parseISO(s.best[0]), 'd MMM yyyy') + ' · ' + s.best[1],
      )}
      {s.ties > 1 && (
        <Text style={muted}>Most recent of {s.ties} days tied for first.</Text>
      )}
      {line('Most caught', s.top.join(', '))}
      {profiles.length > 1 && (
        <>
          <View style={{ height: 1, backgroundColor: c.border }} />
          {profiles.map((p) =>
            bar(p.bird.name, p.kills, s.total, color(p.bird.id)),
          )}
          <Text style={muted}>
            Each bird gets credit for a shared kill. The total counts it once.
          </Text>
        </>
      )}
      <View style={{ height: 1, backgroundColor: c.border }} />
      <Text style={muted}>Monthly kills within the selected dates</Text>
      {months.map((m) =>
        bar(
          format(m, 'MMM yyyy'),
          s.months.get(format(m, 'yyyy-MM')) ?? 0,
          peak,
          c.primary,
        ),
      )}
      {count > 6 && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {nav('‹ Earlier', 1, offset + 6 >= count)}
          {nav('Later ›', -1, offset === 0)}
        </View>
      )}
      <View style={{ height: 1, backgroundColor: c.border }} />
      <Text style={muted}>Quarry distribution · share of kills</Text>
      {s.ranked.map(([name, n]) => bar(name, n, s.total, c.accent, true))}
    </View>
  );
}
