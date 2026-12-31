import { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Line, Path, Circle, Text as Label } from 'react-native-svg';
import { format, parseISO, differenceInCalendarDays } from 'date-fns';
import type { summarize } from '../../services/statisticsService';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';

type Props = {
  profiles: ReturnType<typeof summarize>['profiles'];
  color: (id: number) => string;
};
const num = (v: number) => String(Number(v.toFixed(1)));
export default function WeightChart({ profiles, color }: Props) {
  const { colors: c } = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, pick] = useState<string | null>(null);
  const dates = Array.from(
    new Set(profiles.flatMap((p) => p.series.map((w) => w.date))),
  ).sort();
  const muted = {
    color: c.textSecondary,
    fontFamily: fonts.regular,
    fontSize: 13,
  };
  if (!dates.length)
    return <Text style={muted}>No weigh-ins in this period.</Text>;
  const last = dates.length - 1;
  const index = picked && dates.includes(picked) ? dates.indexOf(picked) : last;
  const day = dates[index];
  const first = parseISO(dates[0]);
  const span = differenceInCalendarDays(parseISO(dates[last]), first);
  const left = 48,
    right = Math.max(left + 1, width - 16);
  const x = (d: string) =>
    left +
    (right - left) *
      (span ? differenceInCalendarDays(parseISO(d), first) / span : 0.5);
  const lo = profiles.reduce(
    (n, p) => Math.min(n, p.min ?? Infinity),
    Infinity,
  );
  const hi = profiles.reduce(
    (n, p) => Math.max(n, p.max ?? -Infinity),
    -Infinity,
  );
  const step = Math.max(5, Math.ceil((hi - lo) / 15) * 5);
  const base = Math.max(0, Math.round(((hi + lo) / 2 - 2 * step) / 5) * 5);
  const y = (g: number) => 174 - ((g - base) * 40) / step;
  const move = (offset: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        offset < 0 ? 'Previous recorded day' : 'Next recorded day'
      }
      disabled={!dates[index + offset]}
      onPress={() => pick(dates[index + offset])}
      style={{
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dates[index + offset] ? 1 : 0.25,
      }}
    >
      <Text style={{ color: c.primary, fontSize: 28 }}>
        {offset < 0 ? '‹' : '›'}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 10 }}>
      <Text style={muted}>Last weigh-in each day · grams</Text>
      <Pressable
        accessible={false}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) => {
          const tap = e.nativeEvent.locationX;
          pick(
            dates.reduce((a, b) =>
              Math.abs(x(b) - tap) < Math.abs(x(a) - tap) ? b : a,
            ),
          );
        }}
        style={{ height: 206 }}
      >
        <View pointerEvents="none">
          {width > 0 && (
            <Svg width={width} height={206}>
              {[0, 1, 2, 3, 4].map((i) => {
                const g = base + i * step;
                return (
                  <SvgGroup
                    key={i}
                    g={g}
                    y={y(g)}
                    right={right}
                    stroke={c.border}
                    ink={c.textSecondary}
                  />
                );
              })}
              <Line
                x1={x(day)}
                x2={x(day)}
                y1={8}
                y2={180}
                stroke={c.textSecondary}
                strokeDasharray="3 4"
              />
              {profiles.map((p) => (
                <Path
                  key={p.bird.id}
                  d={p.series
                    .map(
                      (w, i) => (i ? 'L' : 'M') + x(w.date) + ' ' + y(w.weight),
                    )
                    .join(' ')}
                  stroke={color(p.bird.id)}
                  fill="none"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              ))}
              {profiles.map((p) =>
                p.series
                  .filter(
                    (w) =>
                      p.series.length <= 40 ||
                      w.date === day ||
                      p.series.length === 1,
                  )
                  .map((w) => (
                    <Circle
                      key={p.bird.id + w.date}
                      cx={x(w.date)}
                      cy={y(w.weight)}
                      r={w.date === day ? 6 : 3}
                      fill={color(p.bird.id)}
                      stroke={c.surface}
                      strokeWidth={1.5}
                    />
                  )),
              )}
              {(span ? [0, last] : [0]).map((i) => (
                <Label
                  key={i}
                  x={x(dates[i])}
                  y={199}
                  fill={c.textSecondary}
                  fontSize={11}
                  textAnchor={!span ? 'middle' : i ? 'end' : 'start'}
                >
                  {format(
                    parseISO(dates[i]),
                    span > 365 ? 'MMM yyyy' : 'd MMM',
                  )}
                </Label>
              ))}
            </Svg>
          )}
        </View>
      </Pressable>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: c.primaryLight,
          borderRadius: 14,
        }}
      >
        {move(-1)}
        <Text
          accessibilityLiveRegion="polite"
          style={{ fontFamily: fonts.semiBold, color: c.text }}
        >
          {format(parseISO(day), 'd MMM yyyy')}
        </Text>
        {move(1)}
      </View>
      {profiles.map((p) => {
        const i = p.series.findIndex((w) => w.date === day),
          w = p.series[i],
          prev = p.series[i - 1];
        const delta = w && prev ? w.weight - prev.weight : null;
        const gap = prev
          ? differenceInCalendarDays(parseISO(day), parseISO(prev.date))
          : 0;
        return (
          <View
            key={p.bird.id}
            style={{
              borderLeftWidth: 3,
              borderColor: color(p.bird.id),
              paddingLeft: 10,
              gap: 3,
            }}
          >
            <Text
              style={{ fontFamily: fonts.semiBold, color: color(p.bird.id) }}
            >
              {p.bird.name}{' '}
              {w ? num(w.weight) + ' g · ' + w.time.slice(0, 5) : 'No weigh-in'}
            </Text>
            {w && (
              <Text style={muted}>
                {delta === null
                  ? 'First reading in this period'
                  : (delta > 0 ? '+' : '') +
                    num(delta) +
                    ' g since ' +
                    (gap === 1
                      ? 'yesterday'
                      : format(parseISO(prev.date), 'd MMM yyyy'))}
              </Text>
            )}
          </View>
        );
      })}
      {span > 0 && (
        <Text style={muted}>
          Tap the graph or use the arrows to inspect recorded days. Lines
          connect readings across gaps.
        </Text>
      )}
    </View>
  );
}
function SvgGroup({
  g,
  y,
  right,
  stroke,
  ink,
}: {
  g: number;
  y: number;
  right: number;
  stroke: string;
  ink: string;
}) {
  return (
    <>
      <Line x1={48} x2={right} y1={y} y2={y} stroke={stroke} />
      <Label x={40} y={y + 4} textAnchor="end" fontSize={11} fill={ink}>
        {String(g)}
      </Label>
    </>
  );
}
