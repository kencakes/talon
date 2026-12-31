import { useLogDraft } from '../../hooks/useLogDraft';
import { useState, useCallback, useRef } from 'react';
import { Alert, View, Text, ActivityIndicator, Keyboard } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { Drumstick, Check, Plus } from 'lucide-react-native';
import type { FoodType, FoodUnit } from '../../types';
import { useTheme } from '../../hooks/useTheme';
import { getFoodTypes } from '../../services/foodTypeService';
import {
  getFoodDecision,
  setNoFoodProvided,
} from '../../services/foodDecision';
import {
  getFeedingsForDate,
  calculateFeedingSummary,
  saveProvidedFeeding,
  updateFeeding,
  deleteFeeding,
  type FeedingWithDetails,
} from '../../services/feedingService';
import { formatFoodAmount, getFoodIllustration } from '../../utils/formatFood';
import { getCurrentTime } from '../../utils/dateTime';
import { fonts } from '../../theme/typography';
import SectionCard from '../ui/SectionCard';
import Button from '../ui/Button';
import FormInput from '../ui/FormInput';
import TimeInput from '../ui/TimeInput';
import FoodIllustration from '../FoodIllustration';
import FoodSelector from './FoodSelector';
import FoodUnitSelector from './FoodUnitSelector';
import FeedingSummaryCard from './FeedingSummaryCard';

type Props = {
  revision?: number;
  birdId: number;
  date: string;
  onBusyChange?: (busy: boolean) => void;
};
function numberValue(value: string) {
  const clean = value.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
}

export default function FeedingSection({
  birdId,
  date,
  onBusyChange,
  revision: catchRevision,
}: Props) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [foods, setFoods] = useState<FoodType[]>([]);
  const [rows, setRows] = useState<FeedingWithDetails[]>([]);
  const [none, setNone] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<number | null>(null);
  const [food, setFood] = useState<number | null>(null);
  const [unit, setUnit] = useState<FoodUnit>('grams');
  const [amount, setAmount] = useState('');
  const [grams, setGrams] = useState('');
  const [notes, setNotes] = useState('');
  const [time, setTime] = useState(getCurrentTime);
  const [changedTime, setChangedTime] = useState(false);
  useLogDraft(
    'feeding',
    !!(
      edit !== null ||
      food !== null ||
      amount ||
      grams ||
      notes ||
      changedTime
    ),
  );
  const provided = rows.filter((r) => r.source === 'provided');
  const caught = rows.filter((r) => r.source === 'caught');
  const formVisible = open || (!none && !provided.length);
  const label = { color: colors.text, fontFamily: fonts.medium };
  const panel = {
    backgroundColor: colors.background,
    padding: 12,
    borderRadius: 14,
    gap: 10,
  };

  const reload = useCallback(async () => {
    const id = ++revision.current;
    try {
      const [list, entries, choice] = await Promise.all([
        getFoodTypes(db),
        getFeedingsForDate(db, birdId, date),
        getFoodDecision(db, birdId, date),
      ]);
      if (id !== revision.current) return;
      setFoods(list);
      setRows(entries);
      setNone(!!choice?.noFoodProvided);
      setError(false);
      setReady(true);
    } catch (e) {
      console.warn(e);
      if (id === revision.current) setError(true);
    }
  }, [db, birdId, date]);
  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        revision.current++;
      };
    }, [reload, catchRevision]),
  );

  function start(row?: FeedingWithDetails) {
    setChangedTime(false);
    setOpen(true);
    setEdit(row?.id ?? null);
    setFood(row?.foodTypeId ?? null);
    setAmount(row ? String(row.amount) : '');
    setUnit(row?.unit ?? 'grams');
    setGrams(
      row?.unit === 'pieces' && row.weightInGrams != null
        ? String(row.weightInGrams)
        : '',
    );
    setTime(row?.time ?? getCurrentTime());
    setNotes(row?.notes ?? '');
  }
  async function write(action: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    onBusyChange?.(true);
    Keyboard.dismiss();
    try {
      await action();
      start();
      setOpen(false);
      await reload();
    } catch (e) {
      console.warn(e);
      Alert.alert(
        'Could not save this change',
        'Please check the entry and try again.',
      );
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  function markNone() {
    const confirm = () => {
      void write(() => setNoFoodProvided(db, birdId, date, true));
    };
    if (food !== null || amount || notes || grams || changedTime) {
      Alert.alert(
        'Discard the unfinished feeding?',
        'Saved catches will stay in the log.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Discard and mark none', onPress: confirm },
        ],
      );
    } else confirm();
  }
  function save() {
    if (food === null) return;
    const value = numberValue(amount);
    const weight =
      unit === 'grams' ? value : grams.trim() ? numberValue(grams) : null;
    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      (weight !== null && (!Number.isFinite(weight) || weight <= 0))
    ) {
      Alert.alert('Enter a positive quantity and check the measured weight.');
      return;
    }
    const note = notes.trim() || null;
    if (edit === null) {
      void write(() =>
        saveProvidedFeeding(
          db,
          birdId,
          date,
          food,
          value,
          unit,
          time,
          weight,
          note,
        ),
      );
    } else {
      void write(() =>
        updateFeeding(db, edit, {
          foodTypeId: food,
          amount: value,
          unit,
          time,
          weightInGrams: weight,
          notes: note,
        }),
      );
    }
  }
  if (error && !ready)
    return (
      <SectionCard title="Feeding" icon={Drumstick}>
        <Button title="Retry loading feedings" onPress={reload} />
      </SectionCard>
    );
  if (!ready)
    return (
      <SectionCard title="Feeding" icon={Drumstick}>
        <ActivityIndicator color={colors.primary} />
      </SectionCard>
    );

  return (
    <SectionCard title="Feeding" icon={Drumstick}>
      <View style={{ gap: 16 }} pointerEvents={busy ? 'none' : 'auto'}>
        {error && <Button title="Retry loading feedings" onPress={reload} />}
        {none && (
          <View style={panel}>
            <Text style={label}>No food provided</Text>
            <Text style={{ color: colors.textSecondary }}>
              Food eaten from catches is recorded separately.
            </Text>
            {!open && (
              <Button
                title="Undo"
                variant="secondary"
                onPress={() =>
                  void write(() => setNoFoodProvided(db, birdId, date, false))
                }
              />
            )}
          </View>
        )}

        {!none && !provided.length && (
          <Button
            title="No food provided"
            icon={Check}
            variant="secondary"
            onPress={markNone}
          />
        )}

        {!formVisible &&
          provided.map((row) => {
            const art = getFoodIllustration(row.foodName ?? '');
            return (
              <View style={panel} key={row.id}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  {art && <FoodIllustration food={art} size={52} />}
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={label}>
                      {row.foodName} · {formatFoodAmount(row.amount, row.unit)}
                    </Text>
                    {row.unit === 'pieces' && row.weightInGrams !== null && (
                      <Text style={label}>{row.weightInGrams} g total</Text>
                    )}
                    {!!row.time && (
                      <Text style={{ color: colors.textSecondary }}>
                        {row.time}
                      </Text>
                    )}
                  </View>
                </View>
                {!!row.notes && <Text style={label}>{row.notes}</Text>}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Edit"
                      variant="secondary"
                      onPress={() => start(row)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Delete"
                      variant="danger"
                      onPress={() =>
                        Alert.alert(
                          'Delete feeding?',
                          row.foodName ?? 'Provided food',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () =>
                                void write(() => deleteFeeding(db, row.id)),
                            },
                          ],
                        )
                      }
                    />
                  </View>
                </View>
              </View>
            );
          })}

        {formVisible ? (
          <>
            {none && (
              <Text style={label}>
                Saving a feeding will clear “No food provided”.
              </Text>
            )}
            <TimeInput
              label="Feeding time"
              value={time}
              onChange={(value) => {
                setTime(value);
                setChangedTime(true);
              }}
            />
            <FoodSelector
              foodTypes={foods}
              selectedFoodId={food}
              onSelect={(item) => {
                if (item.id !== food) {
                  setAmount('');
                  setGrams('');
                  setFood(item.id);
                  setUnit(item.defaultUnit);
                }
              }}
            />
            {food !== null && (
              <>
                <FoodUnitSelector
                  value={unit}
                  onChange={(next) => {
                    if (next !== unit) {
                      setUnit(next);
                      setAmount('');
                      setGrams('');
                    }
                  }}
                />
                <FormInput
                  label={unit === 'grams' ? 'Amount (g)' : 'Number of pieces'}
                  keyboardType="decimal-pad"
                  value={amount}
                  onChangeText={setAmount}
                />
                {unit === 'pieces' && (
                  <FormInput
                    label="Total measured weight (g, optional)"
                    keyboardType="decimal-pad"
                    value={grams}
                    onChangeText={setGrams}
                  />
                )}
                <FormInput
                  label="Feeding notes (optional)"
                  value={notes}
                  onChangeText={setNotes}
                />
                <Button
                  title={edit === null ? 'Save feeding' : 'Save changes'}
                  onPress={save}
                  loading={busy}
                  disabled={!amount.trim()}
                />
              </>
            )}
            {open && (
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => {
                  start();
                  setOpen(false);
                }}
              />
            )}
          </>
        ) : (
          <Button
            icon={Plus}
            title={none ? 'Record provided food' : 'Add another feeding'}
            variant="secondary"
            onPress={() => start()}
          />
        )}

        {caught.length > 0 && (
          <View style={panel}>
            <Text style={label}>Food from catches</Text>
            {caught.map((row) => (
              <Text key={row.id} style={label}>
                {row.quarryName} · {formatFoodAmount(row.amount, row.unit)}
              </Text>
            ))}
          </View>
        )}
        {rows.length > 0 && (
          <FeedingSummaryCard summary={calculateFeedingSummary(rows)} />
        )}
      </View>
    </SectionCard>
  );
}
