import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import type { StatsData, summarize } from '../../services/statisticsService';
import { groupDays, performanceStats } from '../../utils/performanceStats';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';
type Props = {
  profiles: ReturnType<typeof summarize>['profiles'];
  catches: StatsData['catches'];
  color: (id: number) => string;
};
const g = (n: number) => Number(n.toFixed(1)) + ' g';
const kills = (n: number) => n + (n === 1 ? ' kill' : ' kills');
export default function PerformanceChart({ profiles, catches, color }: Props) {
  const { colors: c } = useTheme();
  const [mode, setMode] = useState<'weight' | 'month'>('weight');
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [limit, setLimit] = useState(5);
  const birds = profiles.map(({ bird, series }) => {
    const stats = performanceStats(bird.id, series, catches);
    return { ...bird, ...stats, groups: groupDays(stats.days, mode) };
  });
  const max = birds
    .flatMap((b) => b.groups)
    .reduce((n, r) => Math.max(n, r.kills), 1);
  const muted = {
    color: c.textSecondary,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  };
  const bold = { color: c.text, fontFamily: fonts.semiBold, fontSize: 15 };
  return (
    <View style={{ gap: 12 }}>
      <Text style={muted}>
        Each day with a kill counts once toward the average. Talon uses the last
        weigh-in on that date, which may be after the flight.
      </Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {(['weight', 'month'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            onPress={() => {
              setMode(m);
              setOpen(null);
              setMore(false);
            }}
            style={{
              flex: 1,
              minHeight: 44,
              justifyContent: 'center',
              alignItems: 'center',
              borderRadius: 14,
              backgroundColor: mode === m ? c.primary : c.surface,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text
              style={{
                ...bold,
                color: mode === m ? c.primaryForeground : c.text,
              }}
            >
              {m === 'weight' ? 'By weight' : 'By month'}
            </Text>
          </Pressable>
        ))}
      </View>
      {birds.map((b) => (
        <View
          key={b.id}
          style={{
            gap: 6,
            borderTopWidth: 1,
            borderColor: c.border,
            paddingTop: 12,
          }}
        >
          <Text style={{ ...bold, color: color(b.id) }}>{b.name}</Text>
          <Text style={bold}>
            {b.average === null
              ? b.missing
                ? 'No matching weigh-ins'
                : 'No recorded kills'
              : g(b.average) +
                ' average · ' +
                b.days.length +
                (b.days.length === 1 ? ' day' : ' days')}
          </Text>
          {b.missing > 0 && (
            <Text style={muted}>
              {b.missing} {b.missing === 1 ? 'day' : 'days'} with kills excluded
              because weight was missing.
            </Text>
          )}
          {b.groups.slice(0, more ? undefined : 5).map((r) => {
            const id = b.id + '/' + r.key,
              expanded = open === id;
            return (
              <View key={id}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  onPress={() => {
                    setOpen(expanded ? null : id);
                    setLimit(5);
                  }}
                  style={{ gap: 6, paddingVertical: 8 }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 4,
                    }}
                  >
                    <Text style={bold}>
                      {mode === 'weight'
                        ? r.key + ' to <' + (Number(r.key) + 25) + ' g'
                        : format(parseISO(r.key + '-01'), 'MMM yyyy')}
                    </Text>
                    <Text style={muted}>
                      {kills(r.kills)} · {g(r.average)} avg{' '}
                      {expanded ? '−' : '+'}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: c.border,
                    }}
                  >
                    <View
                      style={{
                        height: 8,
                        borderRadius: 4,
                        width: `${(100 * r.kills) / max}%`,
                        backgroundColor: color(b.id),
                      }}
                    />
                  </View>
                </Pressable>
                {expanded && (
                  <View style={{ padding: 10, gap: 8 }}>
                    {r.entries.slice(0, limit).map((d) => (
                      <Text key={d.date} style={muted}>
                        {format(parseISO(d.date), 'd MMM yyyy')} ·{' '}
                        {d.time.slice(0, 5)} · {g(d.weight)} · {kills(d.kills)}
                      </Text>
                    ))}
                    {limit < r.entries.length && (
                      <Pressable
                        accessibilityRole="button"
                        style={{ paddingVertical: 12 }}
                        onPress={() => setLimit(limit + 5)}
                      >
                        <Text style={bold}>More dates</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      ))}
      {birds.some((b) => b.groups.length > 5) && (
        <Pressable
          accessibilityRole="button"
          style={{ paddingVertical: 12 }}
          onPress={() => setMore(!more)}
        >
          <Text style={{ ...bold, color: c.primary }}>
            {more
              ? 'Show fewer'
              : mode === 'month'
                ? 'Show all months'
                : 'Show all weights'}
          </Text>
        </Pressable>
      )}
      {birds.some((b) => b.days.length > 0) && (
        <Text style={muted}>
          Tap a bar for dates and weights. Bars show kills with recorded weights
          on the same scale for both birds. Shared kills count for each bird.
          These counts cannot establish a success rate or an ideal flying
          weight.
        </Text>
      )}
    </View>
  );
}
