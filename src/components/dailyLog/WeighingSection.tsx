import { useState } from 'react';
import { View, Text, Alert, Keyboard } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Scale, Plus } from 'lucide-react-native';
import type { Weighing } from '../../types';
import { useLogDraft } from '../../hooks/useLogDraft';
import { useTheme } from '../../hooks/useTheme';
import { getCurrentTime } from '../../utils/dateTime';
import { formatWeight, formatWeightDifference } from '../../utils/formatWeight';
import {
  updateWeighing,
  saveWeighingForDate,
  deleteWeighing,
} from '../../services/weighingService';
import SectionCard from '../ui/SectionCard';
import Button from '../ui/Button';
import FormInput from '../ui/FormInput';
import TimeInput from '../ui/TimeInput';

type Props = {
  birdId: number;
  date: string;
  weighings: Weighing[];
  yesterdayWeight: number | null;
  flyingWeight: number | null;
  onSaved: () => Promise<void>;
  onBusyChange?: (value: boolean) => void;
};
export default function WeighingSection({
  birdId,
  date,
  weighings,
  yesterdayWeight,
  flyingWeight,
  onSaved,
  onBusyChange,
}: Props) {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<number | null>(null);
  const [time, setTime] = useState(getCurrentTime);
  const [weight, setWeight] = useState('');
  const [notes, setNotes] = useState('');
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const visible = open || !weighings.length;
  useLogDraft('weighing', visible && changed);
  function form(row?: Weighing, show = true) {
    setEdit(row?.id ?? null);
    setTime(row?.time ?? getCurrentTime());
    setWeight(row ? String(row.weight) : '');
    setNotes(row?.notes ?? '');
    setChanged(false);
    setOpen(show);
  }
  const clean = weight.trim().replace(',', '.');
  const value = Number(clean);
  const valid =
    /^\d+(\.\d+)?$/.test(clean) && Number.isFinite(value) && value > 0;
  const current = visible
    ? valid
      ? value
      : null
    : (weighings[0]?.weight ?? null);
  async function save(remove?: number) {
    if (busy) return;
    Keyboard.dismiss();
    setBusy(true);
    onBusyChange?.(true);
    try {
      if (remove !== undefined) await deleteWeighing(db, remove);
      else if (edit !== null)
        await updateWeighing(db, edit, {
          time,
          weight: value,
          notes: notes.trim() || null,
        });
      else
        await saveWeighingForDate(
          db,
          birdId,
          date,
          time,
          value,
          notes.trim() || null,
        );
      form(undefined, false);
      await onSaved();
    } catch {
      Alert.alert('Could not update the weighing. Please try again.');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  const comparisons = [
    ['Yesterday', yesterdayWeight],
    ['Flying weight', flyingWeight],
  ] as const;
  return (
    <SectionCard title="Weighing" icon={Scale}>
      <View style={{ gap: 14 }} pointerEvents={busy ? 'none' : 'auto'}>
        {visible && (
          <>
            <TimeInput
              label="Time of weighing"
              value={time}
              onChange={(v) => {
                setTime(v);
                setChanged(true);
              }}
            />
            <FormInput
              label="Weight (g)"
              keyboardType="decimal-pad"
              value={weight}
              onChangeText={(v) => {
                setWeight(v);
                setChanged(true);
              }}
            />
          </>
        )}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.surfaceSecondary,
            padding: 14,
            borderRadius: 14,
          }}
        >
          {comparisons.map(([title, reference]) => (
            <View key={title} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Text style={{ color: colors.textSecondary }}>{title}</Text>
              <Text style={{ color: colors.text, fontSize: 18 }}>
                {formatWeight(reference)}
              </Text>
              <Text style={{ color: colors.accent }}>
                {formatWeightDifference(
                  current !== null && reference !== null
                    ? current - reference
                    : null,
                )}
              </Text>
            </View>
          ))}
        </View>
        {visible ? (
          <>
            <FormInput
              label="Weighing notes (optional)"
              value={notes}
              onChangeText={(v) => {
                setNotes(v);
                setChanged(true);
              }}
            />
            <Button
              title={edit === null ? 'Save weighing' : 'Save changes'}
              onPress={() => void save()}
              loading={busy}
              disabled={!valid}
            />
            {open && (
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => form(undefined, false)}
              />
            )}
          </>
        ) : (
          <>
            {weighings.map((w) => (
              <View
                key={w.id}
                style={{
                  gap: 8,
                  backgroundColor: colors.background,
                  padding: 12,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: colors.primary, fontSize: 18 }}>
                  {formatWeight(w.weight)} · {w.time}
                </Text>
                {!!w.notes && (
                  <Text style={{ color: colors.text }}>{w.notes}</Text>
                )}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Edit"
                      variant="secondary"
                      onPress={() => form(w)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Delete"
                      variant="danger"
                      onPress={() =>
                        Alert.alert(
                          'Delete weighing?',
                          formatWeight(w.weight) + ' at ' + w.time,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () => void save(w.id),
                            },
                          ],
                        )
                      }
                    />
                  </View>
                </View>
              </View>
            ))}
            <Button
              icon={Plus}
              title="Add another weighing"
              variant="secondary"
              onPress={() => form()}
            />
          </>
        )}
      </View>
    </SectionCard>
  );
}
