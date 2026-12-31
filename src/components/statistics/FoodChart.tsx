import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { format, parseISO } from 'date-fns';
import {
  foodBreakdown,
  type Food,
  type summarize,
} from '../../services/statisticsService';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';
const num = (n: number) => String(Number(n.toFixed(1)));
function amount(a?: { grams: number; pieces: number }) {
  if (!a) return '—';
  const pieces = num(a.pieces) + (a.pieces === 1 ? ' piece' : ' pieces');
  return a.pieces
    ? (a.grams ? num(a.grams) + ' g + ' : '') + pieces
    : num(a.grams) + ' g';
}
type Props = {
  rows: Food[];
  profiles: ReturnType<typeof summarize>['profiles'];
  color: (id: number) => string;
};
export default function FoodChart({ rows, profiles, color }: Props) {
  const { colors: c } = useTheme();
  const [picked, set] = useState<string | null>(null);
  const [page, go] = useState(0);
  const birds = profiles.map(({ bird }) => ({
    ...bird,
    ...foodBreakdown(rows.filter((r) => r.birdId === bird.id)),
  }));
  const all = foodBreakdown(
    rows.filter((r) => birds.some((b) => b.id === r.birdId)),
  );
  const dates = [...all.days.keys()].sort();
  const muted = {
    color: c.textSecondary,
    fontFamily: fonts.regular,
    fontSize: 13,
  };
  const bold = { color: c.text, fontFamily: fonts.semiBold, fontSize: 15 };
  if (!dates.length)
    return <Text style={muted}>No feeding records for this period.</Text>;
  const end =
    dates.length - 7 * Math.min(page, Math.floor((dates.length - 1) / 7));
  const visible = dates.slice(Math.max(0, end - 7), end);
  const day = picked && visible.includes(picked) ? picked : dates[end - 1];
  const max = Math.max(
    1,
    ...visible.flatMap((d) => birds.map((b) => b.days.get(d)?.grams ?? 0)),
  );
  const line = (label: string, value: string, tone = c.text) => (
    <View
      key={label}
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
  const nav = (label: string, offset: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        go((dates.length - end) / 7 + offset);
        set(null);
      }}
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
      {line('Period total', amount(all.total))}
      <Text style={muted}>Recorded days · bars show weighed grams only</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {visible.map((d) => (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: d === day }}
            accessibilityLabel={format(parseISO(d), 'd MMM yyyy')}
            key={d}
            onPress={() => set(d)}
            style={{
              flex: 1,
              alignItems: 'center',
              gap: 6,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: d === day ? c.primaryLight : 'transparent',
            }}
          >
            <View
              style={{
                height: 112,
                flexDirection: 'row',
                alignItems: 'flex-end',
                gap: 2,
              }}
            >
              {birds.map((b) => {
                const a = b.days.get(d);
                return a?.grams ? (
                  <View
                    key={b.id}
                    style={{
                      width: 10,
                      borderRadius: 4,
                      height: Math.max(2, (112 * a.grams) / max),
                      backgroundColor: color(b.id),
                    }}
                  />
                ) : (
                  <Text key={b.id} style={{ ...muted, color: color(b.id) }}>
                    {a ? (a.pieces ? '*' : '0') : '–'}
                  </Text>
                );
              })}
            </View>
            <Text style={{ ...muted, fontSize: 11 }}>
              {format(parseISO(d), 'd/M')}
            </Text>
          </Pressable>
        ))}
      </View>
      {dates.length > 7 && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {nav('‹ Earlier', 1, end <= 7)}
          {nav('Later ›', -1, end === dates.length)}
        </View>
      )}
      <Text style={muted}>* Pieces only · – No record · 0 No food</Text>
      <Text style={bold}>{format(parseISO(day), 'd MMM yyyy')}</Text>
      {birds.map((b) => line(b.name, amount(b.days.get(day)), color(b.id)))}
      <View style={{ height: 1, backgroundColor: c.border }} />
      <Text style={bold}>Daily averages</Text>
      {birds.map((b) =>
        line(
          b.name,
          b.average === null
            ? '—'
            : num(b.average) +
                ' g · ' +
                b.count +
                (b.count === 1 ? ' day' : ' days'),
          color(b.id),
        ),
      )}
      <Text style={muted}>
        Includes recorded zero-food days. Missing days and days with unweighed
        pieces are excluded.
      </Text>
      <View style={{ height: 1, backgroundColor: c.border }} />
      {line('Provided', amount(all.sources.get('provided')))}
      {line('Caught and eaten', amount(all.sources.get('caught')))}
      {all.types.size > 0 && (
        <Text style={muted}>Food types · share of weighed grams</Text>
      )}
      {[...all.types]
        .sort((a, b) => b[1].grams - a[1].grams)
        .map(([name, a]) => (
          <View key={name} style={{ gap: 6 }}>
            {line(name, amount(a))}
            {all.total.grams > 0 && (
              <View
                style={{
                  height: 6,
                  backgroundColor: c.border,
                  borderRadius: 3,
                }}
              >
                <View
                  style={{
                    height: 6,
                    borderRadius: 3,
                    width: `${(100 * a.grams) / all.total.grams}%`,
                    backgroundColor: c.primary,
                  }}
                />
              </View>
            )}
          </View>
        ))}
    </View>
  );
}
