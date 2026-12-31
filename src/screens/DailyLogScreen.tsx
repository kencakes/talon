import {
  type ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Keyboard,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { useSQLiteContext } from "expo-sqlite";
import type { BottomTabParamList } from "../navigation/types";
import { useTheme } from "../hooks/useTheme";
import { useBirds } from "../hooks/useBirds";
import { useDailyLog } from "../hooks/useDailyLog";
import { DraftContext, type LogSection } from "../hooks/useLogDraft";
import { getTodayDate } from "../utils/dateTime";
import { completion, rollover, sameDay, type Day } from "../utils/logDay";
import { fonts } from "../theme/typography";
import type { Bird } from "../types";
import Button from "../components/ui/Button";
import StatusBadge from "../components/ui/StatusBadge";
import BirdSelector from "../components/dailyLog/BirdSelector";
import DateSelector from "../components/dailyLog/DateSelector";
import WeighingSection from "../components/dailyLog/WeighingSection";
import FeedingSection from "../components/dailyLog/FeedingSection";
import HuntingSection from "../components/dailyLog/HuntingSection";
import ObservationsSection from "../components/dailyLog/ObservationsSection";

type Props = BottomTabScreenProps<BottomTabParamList, "DailyLog">;
type Destination = Day & { section?: LogSection };
export default function DailyLogScreen({ route, navigation }: Props) {
  const { colors } = useTheme();
  const { birds, loading, error, refresh } = useBirds();
  const focused = useIsFocused();
  const [day, setDay] = useState<Day>({
    birdId: route.params?.birdId ?? 0,
    date: route.params?.date ?? getTodayDate(),
  });
  const [lastToday, setLastToday] = useState(getTodayDate);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const drafts = useRef(new Set<LogSection>()).current;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [jump, setJump] = useState<{ section?: LogSection } | null>(null);
  const pending = useRef(false);
  const birdId = day.birdId || birds[0]?.id || 0;
  useEffect(() => {
    if (!day.birdId && birdId)
      setDay((old) => (old.birdId ? old : { ...old, birdId }));
  }, [birdId, day.birdId]);
  const choose = useCallback(
    (target: Destination) => {
      if (busy || pending.current) return;
      const changed = !sameDay({ birdId, date: day.date }, target);
      const apply = () => {
        Keyboard.dismiss();
        if (changed) {
          setDay({ birdId: target.birdId, date: target.date });
          if (target.date !== day.date) {
            setHeld(false);
            setLastToday(getTodayDate());
          }
        }
        if (changed || target.section) setJump({ section: target.section });
      };
      if (changed && drafts.size) {
        pending.current = true;
        Alert.alert(
          "Discard unsaved changes?",
          Array.from(drafts).join(", ") +
            " will be reset if you switch. Saved records will stay in place.",
          [
            {
              text: "Keep editing",
              style: "cancel",
              onPress: () => {
                pending.current = false;
              },
            },
            {
              text: "Discard and switch",
              style: "destructive",
              onPress: () => {
                pending.current = false;
                apply();
              },
            },
          ],
          { cancelable: false },
        );
      } else apply();
    },
    [busy, birdId, day.date, drafts],
  );
  useEffect(() => {
    const p = route.params;
    if (
      !focused ||
      busy ||
      !birdId ||
      !p ||
      (!p.date && !p.birdId && !p.section)
    )
      return;
    navigation.setParams({
      birdId: undefined,
      date: undefined,
      section: undefined,
    });
    choose({
      birdId: p.birdId ?? birdId,
      date: p.date ?? day.date,
      section: p.section,
    });
  }, [route.params, focused, busy, birdId, navigation, choose, day.date]);
  useEffect(() => {
    if (!focused || !birdId || route.params?.date || route.params?.birdId)
      return;
    function check() {
      const today = getTodayDate();
      if (today === lastToday || pending.current) return;
      const action = rollover(
        day.date,
        lastToday,
        today,
        busy || drafts.size > 0,
      );
      if (action === "hold") setHeld(true);
      if (action === "follow") choose({ birdId, date: today });
      setLastToday(today);
    }
    check();
    const interval = setInterval(check, 15000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") check();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [
    focused,
    birdId,
    route.params,
    day.date,
    lastToday,
    busy,
    drafts,
    choose,
  ]);

  const [offsets, setOffsets] = useState<Partial<Record<LogSection, number>>>(
    {},
  );
  const [base, setBase] = useState<number | null>(null);
  const handleOffset = useCallback(
    (s: LogSection, y: number) =>
      setOffsets((prev) => (prev[s] === y ? prev : { ...prev, [s]: y })),
    [],
  );
  useEffect(() => {
    if (!jump || !focused) return;
    const section = jump.section;
    const offset = section ? offsets[section] : 0;
    if (section && (offset === undefined || base === null)) return;
    const timer = setTimeout(() => {
      scroll.current?.scrollTo({
        y: section ? Math.max(0, (base ?? 0) + (offset ?? 0) - 12) : 0,
        animated: !!section,
      });
      setJump(null);
    }, 220);
    return () => clearTimeout(timer);
  }, [jump, base, offsets, focused]);
  const [rev, setRev] = useState(0);
  const onBusy = useCallback((v: boolean) => {
    setBusy(v);
    if (!v) setRev((x) => x + 1);
  }, []);
  const [stats, setStats] = useState<{ key: string; label: string } | null>(
    null,
  );
  const db = useSQLiteContext();
  const key = birdId + "-" + day.date;
  useEffect(() => {
    if (!focused || !birdId) return;
    let current = true;
    db.getFirstAsync<{ w: number; f: number }>(
      `SELECT
     EXISTS(SELECT 1 FROM weighings WHERE dailyLogId=d.id) AS w,
     (d.noFoodProvided=1 OR EXISTS(SELECT 1 FROM feedings WHERE dailyLogId=d.id)) AS f
     FROM dailyLogs d WHERE d.birdId=? AND d.date=?`,
      birdId,
      day.date,
    )
      .then((row) => {
        if (current)
          setStats({ key, label: completion(row?.w ?? 0, row?.f ?? 0) });
      })
      .catch(() => {
        if (current) setStats(null);
      });
    return () => {
      current = false;
    };
  }, [focused, rev, birdId, day.date, key, db]);
  const label = stats?.key === key ? stats.label : null;
  const stamp = day.date;
  return (
    <DraftContext.Provider value={drafts}>
      <SafeAreaView
        edges={["top", "left", "right"]}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 18 }}
        >
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.headingBold,
                fontSize: 30,
                color: colors.primary,
              }}
            >
              Daily log
            </Text>
            {label && (
              <StatusBadge
                label={label}
                variant={label === "Complete" ? "success" : "neutral"}
              />
            )}
          </View>
          {error && <Button title="Retry loading birds" onPress={refresh} />}
          {!birds.length ? (
            loading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <Text style={{ color: colors.text }}>No active birds.</Text>
            )
          ) : (
            <>
              <BirdSelector
                birds={birds}
                selectedBirdId={birdId}
                disabled={busy}
                onSelect={(id) => choose({ birdId: id, date: stamp })}
              />
              <DateSelector
                date={stamp}
                disabled={busy}
                onChange={(date) => choose({ birdId, date })}
              />
              {held && (
                <Text style={{ color: colors.text }}>
                  The date changed. This log stayed open to protect your work.
                  Save it before tapping Back to today.
                </Text>
              )}
              <View onLayout={(e) => setBase(e.nativeEvent.layout.y)}>
                <LogBody
                  key={key}
                  birdId={birdId}
                  date={stamp}
                  birds={birds}
                  onBusy={onBusy}
                  onOffset={handleOffset}
                />
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </DraftContext.Provider>
  );
}

type BodyProps = Day & {
  birds: Bird[];
  onBusy: (busy: boolean) => void;
  onOffset: (section: LogSection, y: number) => void;
};
function LogBody({ birdId, date, birds, onBusy, onOffset }: BodyProps) {
  const { colors } = useTheme();
  const log = useDailyLog(birdId, date);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!log.loading && !log.error) setLoaded(true);
  }, [log.loading, log.error]);
  const props = { birdId, date, onBusyChange: onBusy };
  return (
    <View style={{ gap: 20 }}>
      <View onLayout={(e) => onOffset("weighing", e.nativeEvent.layout.y)}>
        {log.error && (
          <Button title="Retry weighing records" onPress={log.refresh} />
        )}
        {loaded || (!log.loading && !log.error) ? (
          <WeighingSection
            {...props}
            weighings={log.weighings}
            yesterdayWeight={log.yesterdayWeighing?.weight ?? null}
            flyingWeight={log.flyingWeight?.weight ?? null}
            onSaved={log.refresh}
          />
        ) : (
          !log.error && <ActivityIndicator color={colors.primary} />
        )}
      </View>
      <View onLayout={(e) => onOffset("feeding", e.nativeEvent.layout.y)}>
        <FeedingSection {...props} revision={revision} />
      </View>
      <View onLayout={(e) => onOffset("hunting", e.nativeEvent.layout.y)}>
        <HuntingSection
          {...props}
          birds={birds}
          onSaved={() => setRevision((n) => n + 1)}
        />
      </View>
      <View onLayout={(e) => onOffset("observations", e.nativeEvent.layout.y)}>
        <ObservationsSection {...props} />
      </View>
    </View>
  );
}
