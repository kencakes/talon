import SeasonReport from '../components/statistics/SeasonReport';
import PerformanceChart from '../components/statistics/PerformanceChart';
import HuntingChart from '../components/statistics/HuntingChart';
import FoodChart from '../components/statistics/FoodChart';
import WeightChart from '../components/statistics/WeightChart';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
import { format, parseISO } from 'date-fns';
import Screen from '../components/ui/Screen';
import Button from '../components/ui/Button';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import {
  dayKey,
  rangeFor,
  periods,
  validSeason,
  type Period,
  type Season,
} from '../utils/statisticsRange';
import {
  readStatistics,
  summarize,
  type StatsData,
} from '../services/statisticsService';

const SEASON_KEY = 'talon.stats.season.v1';
const todayKey = () => dayKey(new Date());
const display = (key: string) => format(parseISO(key), 'd MMM yyyy');
const short = (key: string) => format(parseISO(key), 'dd/MM/yyyy');
const inputKey = (text: string) => text.trim().split('/').reverse().join('-');
const number = (n: number) => String(Number(n.toFixed(1)));
const grams = (n: number | null) => (n === null ? '—' : number(n) + ' g');
const initial = { start: '', end: '' };
function savedSeason() {
  try {
    const raw = Storage.getItemSync(SEASON_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && validSeason(parsed)) return parsed as Season;
    }
  } catch {
    /* The date controls remain usable if preferences are unavailable. */
  }
  return null;
}
export default function StatisticsScreen() {
  const db = useSQLiteContext();
  const { colors: c, isDark } = useTheme();
  const [today, setToday] = useState(todayKey);
  const [period, setPeriod] = useState<Period>('30D');
  const [season, setSeason] = useState<Season | null>(savedSeason);
  const [draft, setDraft] = useState<Season | null>(null);
  const [bird, setBird] = useState<number | null>(null);
  const [result, setResult] = useState<{ key: string; data: StatsData } | null>(
    null,
  );
  const [failure, setFailure] = useState(false);
  const [retry, setRetry] = useState(0);
  const range = rangeFor(period, today, season);
  const start = range?.start ?? null,
    end = range?.end;
  const key = (start ?? 'all') + '_' + end;
  useEffect(() => {
    const timer = setInterval(() => setToday(todayKey()), 30000);
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setToday(todayKey());
        setRetry((n) => n + 1);
      }
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setFailure(false);
      if (end)
        readStatistics(db, { start, end })
          .then((data) => {
            if (active) setResult({ data, key });
          })
          .catch((e) => {
            console.warn(e);
            if (active) setFailure(true);
          });
      return () => {
        active = false;
      };
    }, [db, start, end, key, retry]),
  );
  function edit() {
    setDraft(
      season ? { start: short(season.start), end: short(season.end) } : initial,
    );
  }
  function apply() {
    if (!draft) return;
    const next = { start: inputKey(draft.start), end: inputKey(draft.end) };
    if (!validSeason(next) || next.start > today) {
      Alert.alert(
        'Check your season dates',
        'Use DD/MM/YYYY. Start on or before today and end on or after the start.',
      );
      return;
    }
    try {
      Storage.setItemSync(SEASON_KEY, JSON.stringify(next));
    } catch {
      Alert.alert('Season applied for this session only.');
    }
    setSeason(next);
    setDraft(null);
  }
  const data = result?.key === key ? result.data : null;
  const selected = data?.birds.some((b) => b.id === bird) ? bird : null;
  const summary = data ? summarize(data, selected) : null;
  const color = (id: number) =>
    data?.birds.findIndex((b) => b.id === id) === 1
      ? isDark
        ? '#E7AA7E'
        : '#985332'
      : c.primary;
  const panel = {
    backgroundColor: c.surface,
    borderColor: c.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  };
  const title = { fontFamily: fonts.heading, fontSize: 21, color: c.text };
  const body = {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: c.text,
  };
  const muted = { ...body, fontSize: 13, color: c.textSecondary };
  const row = (label: string, value: string) => (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10,
        flexWrap: 'wrap',
      }}
    >
      <Text style={muted}>{label}</Text>
      <Text style={{ ...body, fontFamily: fonts.semiBold }}>{value}</Text>
    </View>
  );
  return (
    <Screen>
      <View style={{ gap: 16 }}>
        <Text style={{ ...title, fontSize: 30, color: c.primary }}>
          Statistics
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {periods.map((p) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: p === period }}
              key={p}
              onPress={() => {
                setPeriod(p);
                if (p === 'Season' && !season) edit();
                else setDraft(null);
              }}
              style={{
                minWidth: '30%',
                flexGrow: 1,
                paddingHorizontal: 8,
                borderRadius: 13,
                minHeight: 42,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: p === period ? c.primary : c.surface,
                borderWidth: 1,
                borderColor: p === period ? c.primary : c.border,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.medium,
                  color: p === period ? c.primaryForeground : c.text,
                }}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
        {period === 'Season' &&
          (draft ? (
            <View style={panel}>
              <Text style={title}>Season dates</Text>
              <Text style={muted}>
                Both dates are included. An ongoing season shows records through
                today.
              </Text>
              {(['start', 'end'] as const).map((field) => (
                <View key={field} style={{ gap: 4 }}>
                  <Text style={body}>
                    {field === 'start' ? 'Start date' : 'End date'}
                  </Text>
                  <TextInput
                    value={draft[field]}
                    accessibilityLabel={field + ' date'}
                    maxLength={10}
                    placeholder="DD/MM/YYYY"
                    placeholderTextColor={c.textSecondary}
                    keyboardType="number-pad"
                    onChangeText={(value) => {
                      const digits = value.replace(/\D/g, '').slice(0, 8);
                      const parts = [
                        digits.slice(0, 2),
                        digits.slice(2, 4),
                        digits.slice(4),
                      ].filter(Boolean);
                      setDraft({ ...draft, [field]: parts.join('/') });
                    }}
                    style={{
                      ...body,
                      padding: 12,
                      borderColor: c.border,
                      borderWidth: 1,
                      borderRadius: 12,
                    }}
                  />
                </View>
              ))}
              <Button title="Apply season" onPress={apply} />
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => {
                  setDraft(null);
                  if (!season) setPeriod('30D');
                }}
              />
            </View>
          ) : (
            <Button
              title={season ? 'Change season dates' : 'Choose season dates'}
              variant="secondary"
              onPress={edit}
            />
          ))}
        {range && !draft && (
          <>
            <Text style={muted}>
              {range.start
                ? display(range.start) + ' – ' + display(range.end)
                : 'All records through ' + display(range.end)}
            </Text>
            {failure ? (
              <Button
                title="Retry loading statistics"
                onPress={() => setRetry((n) => n + 1)}
              />
            ) : !data || !summary ? (
              <ActivityIndicator color={c.primary} />
            ) : !data.birds.length ? (
              <Text style={body}>No active birds.</Text>
            ) : (
              <>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[{ id: null, name: 'Both' }, ...data.birds].map((b) => {
                    const active = b.id === selected;
                    const tone = b.id === null ? c.primary : color(b.id);
                    return (
                      <Pressable
                        key={b.id ?? 'both'}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => setBird(b.id)}
                        style={{
                          flex: 1,
                          borderWidth: 1,
                          borderColor: tone,
                          backgroundColor: active ? tone : c.surface,
                          borderRadius: 14,
                          minHeight: 46,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: fonts.semiBold,
                            color: active ? c.primaryForeground : tone,
                          }}
                        >
                          {b.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {period === 'Season' && range.start && (
                  <View style={panel}>
                    <SeasonReport
                      data={data}
                      selected={selected}
                      start={range.start}
                      end={range.end}
                    />
                  </View>
                )}
                <View style={panel}>
                  <Text style={title}>Weight trend</Text>
                  <WeightChart
                    key={key + ':' + selected}
                    profiles={summary.profiles}
                    color={color}
                  />
                </View>
                <View style={panel}>
                  <Text style={title}>Food consumption</Text>
                  <FoodChart
                    key={key + ':' + selected}
                    rows={data.food}
                    profiles={summary.profiles}
                    color={color}
                  />
                </View>
                <View style={panel}>
                  <Text style={title}>
                    {period === 'All'
                      ? 'Lifetime hunting records'
                      : period === 'Season'
                        ? 'Season hunting records'
                        : 'Hunting records'}
                  </Text>
                  <HuntingChart
                    key={key + ':' + selected}
                    rows={data.catches}
                    profiles={summary.profiles}
                    color={color}
                    start={start}
                    end={end ?? today}
                  />
                </View>
                <View style={panel}>
                  <Text style={title}>Weight and catches</Text>
                  <PerformanceChart
                    key={key + ':' + selected}
                    profiles={summary.profiles}
                    catches={data.catches}
                    color={color}
                  />
                </View>
                <View style={panel}>
                  <Text style={title}>
                    {selected === null
                      ? 'Combined overview'
                      : summary.profiles[0]?.bird.name + ' · Overview'}
                  </Text>
                  {row('Completed daily logs', String(summary.totals.complete))}
                  {row('Kills', String(summary.totals.kills))}
                  {row(
                    'Recorded food weight',
                    summary.totals.hasFood && summary.totals.grams > 0
                      ? grams(summary.totals.grams)
                      : '—',
                  )}
                  {summary.totals.pieces > 0 &&
                    row(
                      'Additional unweighed pieces',
                      number(summary.totals.pieces),
                    )}
                  {selected === null && (
                    <Text style={muted}>
                      Shared catches count once here. Each bird gets credit for
                      participating.
                    </Text>
                  )}
                </View>
                {summary.profiles.map((p) => (
                  <View style={panel} key={p.bird.id}>
                    <Text style={{ ...title, color: color(p.bird.id) }}>
                      {p.bird.name}
                    </Text>
                    {p.latest ? (
                      <>
                        <Text style={muted}>
                          Latest weigh-in · {display(p.latest.date)} at{' '}
                          {p.latest.time}
                        </Text>
                        <Text
                          style={{
                            ...title,
                            fontSize: 32,
                            color: color(p.bird.id),
                          }}
                        >
                          {grams(p.latest.weight)}
                        </Text>
                        {row('Days weighed', String(p.series.length))}
                        {row('Average weight', grams(p.mean))}
                        {row(
                          'Lowest / highest',
                          grams(p.min) + ' / ' + grams(p.max),
                        )}
                        {row(
                          'First to last change',
                          p.change === null
                            ? '—'
                            : (p.change > 0 ? '+' : '') + grams(p.change),
                        )}
                      </>
                    ) : (
                      <Text style={muted}>No weighings in this period.</Text>
                    )}
                    {row('Kills including shared', String(p.kills))}
                    {row('Days with a catch', String(p.catchDays))}
                  </View>
                ))}
                <Text style={muted}>
                  Weight statistics use the last measurement of each recorded
                  day. Days without a weighing are skipped.
                </Text>
              </>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}
