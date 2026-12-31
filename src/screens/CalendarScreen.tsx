import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSQLiteContext } from 'expo-sqlite';
import { format, parseISO, addMonths } from 'date-fns';
import { ChevronRight, ChevronLeft, Pill, Target } from 'lucide-react-native';
import type { BottomTabParamList } from '../navigation/types';
import {
  readMonth,
  buildDay,
  calendarDays,
  type MonthData,
} from '../services/calendarService';
import { getDailyLogStatusLabel } from '../utils/dailyLogStatus';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import Screen from '../components/ui/Screen';
import Button from '../components/ui/Button';
import StatusBadge from '../components/ui/StatusBadge';

const todayKey = () => format(new Date(), 'yyyy-MM-dd');
type Props = BottomTabScreenProps<BottomTabParamList, 'Calendar'>;
export default function CalendarScreen({ navigation }: Props) {
  const db = useSQLiteContext();
  const { colors: c, isDark } = useTheme();
  const [today, setToday] = useState(todayKey);
  const [date, setDate] = useState(todayKey);
  const [filter, setFilter] = useState<number | null>(null);
  const [result, setResult] = useState<{
    month: string;
    data: MonthData;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const month = date.slice(0, 7);
  const current = today.slice(0, 7);
  useFocusEffect(
    useCallback(() => {
      let active = true,
        request = 0;
      async function load() {
        const id = ++request;
        setFailed(false);
        setToday(todayKey());
        try {
          const data = await readMonth(db, month);
          if (active && request === id) setResult({ month, data });
        } catch (e) {
          if (active && request === id) {
            console.warn(e);
            setFailed(true);
          }
        }
      }
      void load();
      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') void load();
      });
      const timer = setInterval(() => setToday(todayKey()), 30000);
      return () => {
        active = false;
        listener.remove();
        clearInterval(timer);
      };
    }, [db, month, retry]),
  );

  if (failed)
    return (
      <Screen>
        <Text style={{ color: c.danger, marginBottom: 14 }}>
          Could not load this month.
        </Text>
        <Button title="Try again" onPress={() => setRetry((x) => x + 1)} />
      </Screen>
    );
  if (!result || result.month !== month)
    return (
      <Screen>
        <ActivityIndicator color={c.primary} />
      </Screen>
    );
  const data = result.data;
  if (!data.birds.length)
    return (
      <Screen>
        <Text style={{ color: c.text }}>No active birds.</Text>
      </Screen>
    );
  const selected = data.birds.some((b) => b.id === filter) ? filter : null;
  const birds = data.birds.filter(
    (b) => selected === null || b.id === selected,
  );
  function ink(id: number) {
    const index = data.birds.findIndex((b) => b.id === id);
    return index % 2 === 0
      ? isDark
        ? '#A8C9A6'
        : '#356348'
      : isDark
        ? '#E7AA7E'
        : '#985332';
  }
  const days = calendarDays(month).map((key) => buildDay(data, birds, key));
  const chosen = days.find((d) => d.date === date)!;
  const elapsed = days.filter(
    (d) => d.date.startsWith(month) && d.date <= today,
  );
  const complete = elapsed.reduce(
    (n, d) => n + d.entries.filter((e) => e.status === 'complete').length,
    0,
  );
  const kills = elapsed.reduce((n, d) => n + d.kills, 0);
  const treatmentCount = elapsed.reduce(
    (n, d) => n + d.entries.reduce((a, e) => a + e.treatments.length, 0),
    0,
  );
  const panel = {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  };
  const title = { fontFamily: fonts.heading, fontSize: 21, color: c.text };
  const body = { fontFamily: fonts.regular, color: c.text, lineHeight: 21 };
  const muted = {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: c.textSecondary,
  };
  const move = (delta: number) => {
    const next = format(addMonths(parseISO(date), delta), 'yyyy-MM-dd');
    setDate(next > today ? today : next);
  };
  return (
    <Screen>
      <View style={{ gap: 16 }}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={{ ...title, fontSize: 30, color: c.primary }}>
            Calendar
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDate(todayKey())}
            style={{
              padding: 12,
              borderRadius: 14,
              backgroundColor: c.primaryLight,
            }}
          >
            <Text style={{ fontFamily: fonts.semiBold, color: c.primary }}>
              Today
            </Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[{ id: null, name: 'Both' }, ...data.birds].map((b) => {
            const active = b.id === selected;
            const color = b.id === null ? c.primary : ink(b.id);
            return (
              <Pressable
                key={b.id ?? 'both'}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(b.id)}
                style={{
                  flex: 1,
                  minHeight: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: color,
                  backgroundColor: active ? color : c.surface,
                }}
              >
                <Text
                  style={{
                    fontFamily: fonts.semiBold,
                    color: active ? c.primaryForeground : color,
                  }}
                >
                  {b.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ ...panel, paddingHorizontal: 5 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous month"
              onPress={() => move(-1)}
              style={{ padding: 11 }}
            >
              <ChevronLeft size={22} color={c.primary} />
            </Pressable>
            <Text style={title}>{format(parseISO(date), 'MMMM yyyy')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next month"
              disabled={month >= current}
              onPress={() => move(1)}
              style={{ padding: 11, opacity: month >= current ? 0.25 : 1 }}
            >
              <ChevronRight size={22} color={c.primary} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row' }}>
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((day) => (
              <Text
                key={day}
                style={{ ...muted, flex: 1, textAlign: 'center' }}
              >
                {day}
              </Text>
            ))}
          </View>
          <View>
            {Array.from({ length: days.length / 7 }, (_, week) => (
              <View key={week} style={{ flexDirection: 'row' }}>
                {days.slice(week * 7, week * 7 + 7).map((d) => {
                  if (!d.date.startsWith(month))
                    return <View key={d.date} style={{ flex: 1 }} />;
                  const future = d.date > today,
                    active = d.date === date;
                  const description = d.entries
                    .map(
                      (e) =>
                        e.bird.name + ' ' + getDailyLogStatusLabel(e.status),
                    )
                    .join(', ');
                  return (
                    <Pressable
                      key={d.date}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: active,
                        disabled: future,
                      }}
                      accessibilityLabel={
                        format(parseISO(d.date), 'd MMMM') +
                        (future
                          ? ''
                          : ', ' +
                            description +
                            ', ' +
                            d.kills +
                            ' kills' +
                            (d.treated ? ', deworming' : ''))
                      }
                      disabled={future}
                      onPress={() => setDate(d.date)}
                      style={{
                        flex: 1,
                        minHeight: 60,
                        paddingVertical: 5,
                        borderWidth: 1,
                        borderRadius: 10,
                        alignItems: 'center',
                        gap: 5,
                        opacity: future ? 0.35 : 1,
                        backgroundColor: active
                          ? c.primaryLight
                          : 'transparent',
                        borderColor:
                          d.date === today ? c.primary : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: active ? fonts.bold : fonts.medium,
                          color: c.text,
                        }}
                      >
                        {Number(d.date.slice(-2))}
                      </Text>
                      {!future && (
                        <>
                          <View style={{ flexDirection: 'row', gap: 4 }}>
                            {d.entries.map((e) => (
                              <View
                                key={e.bird.id}
                                style={{
                                  height: 8,
                                  width: 8,
                                  borderRadius: 4,
                                  borderWidth: 1.5,
                                  borderColor: ink(e.bird.id),
                                  opacity: e.status === 'missing' ? 0 : 1,
                                  backgroundColor:
                                    e.status === 'complete'
                                      ? ink(e.bird.id)
                                      : 'transparent',
                                }}
                              />
                            ))}
                          </View>
                          <View
                            style={{
                              flexDirection: 'row',
                              gap: 2,
                              alignItems: 'center',
                            }}
                          >
                            {d.kills > 0 && (
                              <Text
                                style={{
                                  fontFamily: fonts.semiBold,
                                  color: c.accent,
                                  fontSize: 11,
                                }}
                              >
                                ×{d.kills}
                              </Text>
                            )}
                            {d.treated && <Pill size={11} color={c.primary} />}
                          </View>
                        </>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <View style={{ paddingHorizontal: 9, gap: 5 }}>
            <Text style={muted}>● Complete ○ Incomplete Blank = no log</Text>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <Text style={muted}>× Kills</Text>
              <Pill size={14} color={c.primary} />
              <Text style={muted}>Deworming recorded</Text>
            </View>
          </View>
        </View>
        <Text style={title}>{format(parseISO(date), 'EEEE, d MMMM')}</Text>
        {chosen.entries.map(({ bird, log, catches, treatments, status }) => {
          const amounts: string[] = [];
          if (log?.grams) amounts.push(Number(log.grams.toFixed(1)) + ' g');
          if (log?.pieces)
            amounts.push(
              log.pieces + (log.pieces === 1 ? ' piece' : ' pieces'),
            );
          return (
            <View style={panel} key={bird.id}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                }}
              >
                <Text style={{ ...title, color: ink(bird.id) }}>
                  {bird.name}
                </Text>
                <StatusBadge
                  label={getDailyLogStatusLabel(status)}
                  variant={
                    status === 'complete'
                      ? 'success'
                      : status === 'incomplete'
                        ? 'warning'
                        : 'neutral'
                  }
                />
              </View>
              {!!log?.weighings && (
                <Text style={body}>
                  Latest weight · {log.weight} g at {log.time}
                  {log.weighings > 1
                    ? ' (' + log.weighings + ' weighings)'
                    : ''}
                </Text>
              )}
              {!!log?.none && <Text style={body}>No food provided</Text>}
              {!!amounts.length && (
                <Text style={body}>Consumed · {amounts.join(' + ')}</Text>
              )}
              {catches.map((item) => (
                <View
                  key={item.id}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
                >
                  <Target size={16} color={c.accent} />
                  <Text style={body}>
                    {item.name} × {item.quantity}
                    {data.catches.some(
                      (x) => x.id === item.id && x.birdId !== bird.id,
                    )
                      ? ' (shared)'
                      : ''}
                  </Text>
                </View>
              ))}
              {treatments.map((t, i) => (
                <Text key={i} style={body}>
                  Deworming · {t.productName}
                </Text>
              ))}
              {!!log?.behaviour && (
                <Text style={body}>Behaviour · {log.behaviour}</Text>
              )}
              {!!log?.responsiveness && (
                <Text style={body}>
                  Responsiveness · {log.responsiveness.replace(/_/g, ' ')}
                </Text>
              )}
              {!!log?.comments && <Text style={body}>{log.comments}</Text>}
              <Button
                title={status === 'missing' ? 'Add entry' : 'Open daily log'}
                variant="secondary"
                onPress={() =>
                  navigation.navigate('DailyLog', { birdId: bird.id, date })
                }
              />
            </View>
          );
        })}
        <View style={panel}>
          <Text style={title}>{format(parseISO(date), 'MMMM')} totals</Text>
          <Text style={body}>
            {complete} completed logs · {kills} kills · {treatmentCount}{' '}
            treatments
          </Text>
          {selected === null && (
            <Text style={muted}>
              Shared catches count once in the combined total.
            </Text>
          )}
        </View>
      </View>
    </Screen>
  );
}
