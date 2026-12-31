import { useState } from 'react';
import { View, Text, Alert, ActivityIndicator } from 'react-native';
import { Target, Plus } from 'lucide-react-native';
import { useSQLiteContext } from 'expo-sqlite';
import type { Bird } from '../../types';
import {
  getCatchConsumption,
  saveCatchWithConsumption,
  deleteCatchWithConsumption,
} from '../../services/catchManagementService';
import { useHunting } from '../../hooks/useHunting';
import { useLogDraft } from '../../hooks/useLogDraft';
import { useTheme } from '../../hooks/useTheme';
import { formatKillCount } from '../../utils/hunting';
import Button from '../ui/Button';
import SectionCard from '../ui/SectionCard';
import StatusBadge from '../ui/StatusBadge';
import FormInput from '../ui/FormInput';
import QuarrySelector, { QuarryIllustration } from './QuarrySelector';

type Props = {
  birdId: number;
  birds: Bird[];
  date: string;
  onSaved: () => void;
  onBusyChange?: (value: boolean) => void;
};
type Draft = {
  id?: number;
  species: number | null;
  quantity: number;
  notes: string;
  ids: number[];
  grams: Record<number, string>;
  shared: boolean;
};
export default function HuntingSection({
  birdId,
  birds,
  date,
  onSaved,
  onBusyChange,
}: Props) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const {
    catches,
    quarrySpecies,
    totalKills,
    sharedKills,
    loading,
    error,
    refresh,
  } = useHunting(birdId, date);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  useLogDraft('hunting', !!draft);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    onBusyChange?.(true);
    try {
      await action();
    } catch (e) {
      Alert.alert(
        'Could not update catch',
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  async function done() {
    setDraft(null);
    await refresh();
    onSaved();
  }
  function save() {
    if (!draft || draft.species === null) return;
    const quarrySpeciesId = draft.species;
    const commit = () =>
      void run(async () => {
        const participants = draft.ids.map((id) => {
          const raw = (draft.grams[id] ?? '').trim().replace(',', '.');
          if (
            raw &&
            (!/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)))
          )
            throw new Error('Check the grams consumed.');
          return { birdId: id, consumedGrams: raw ? Number(raw) : null };
        });
        await saveCatchWithConsumption(db, {
          date,
          catchId: draft.id,
          quarrySpeciesId,
          participants,
          quantity: draft.quantity,
          notes: draft.notes.trim() || null,
        });
        await done();
      });
    if (draft.id && (draft.shared || draft.ids.length > 1)) {
      Alert.alert(
        'Update shared catch?',
        'Changes apply to all participants. Removing a bird also removes its linked food record.',
        [{ text: 'Cancel' }, { text: 'Save changes', onPress: commit }],
      );
    } else commit();
  }
  const text = { color: colors.text };
  return (
    <SectionCard
      title="Hunting"
      icon={Target}
      action={<StatusBadge label={formatKillCount(totalKills)} />}
    >
      <View style={{ gap: 14 }} pointerEvents={busy ? 'none' : 'auto'}>
        {error && <Button title="Retry loading catches" onPress={refresh} />}
        {draft ? (
          <>
            <QuarrySelector
              species={quarrySpecies}
              selectedId={draft.species}
              onSelect={(species) => setDraft({ ...draft, species })}
              quantity={draft.quantity}
              onQuantityChange={(quantity) => setDraft({ ...draft, quantity })}
              onSpeciesAdded={refresh}
              disabled={busy}
            />
            {birds
              .filter((b) => b.id !== birdId)
              .map((b) => {
                const selected = draft.ids.includes(b.id);
                return (
                  <Button
                    key={b.id}
                    title={(selected ? '✓ ' : '') + 'Shared with ' + b.name}
                    variant={selected ? 'primary' : 'secondary'}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        ids: selected
                          ? draft.ids.filter((id) => id !== b.id)
                          : [...draft.ids, b.id],
                      })
                    }
                  />
                );
              })}
            {draft.ids.map((id) => (
              <FormInput
                key={id}
                label={
                  'Consumed by ' +
                  (birds.find((b) => b.id === id)?.name ?? 'Bird ' + id) +
                  ' (g, optional)'
                }
                keyboardType="decimal-pad"
                value={draft.grams[id] ?? ''}
                onChangeText={(value) =>
                  setDraft({ ...draft, grams: { ...draft.grams, [id]: value } })
                }
              />
            ))}
            <FormInput
              label="Notes (optional)"
              multiline
              value={draft.notes}
              onChangeText={(notes) => setDraft({ ...draft, notes })}
            />
            <Button
              title={draft.id ? 'Save changes' : 'Save catch'}
              disabled={!draft.species || loading}
              onPress={save}
              loading={busy}
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => setDraft(null)}
            />
          </>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            {catches.map((c) => (
              <View
                key={c.id}
                style={{
                  gap: 10,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: colors.background,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <QuarryIllustration name={c.quarryName} size={56} />
                  <View style={{ flex: 1, gap: 5 }}>
                    <Text style={{ color: colors.primary, fontSize: 18 }}>
                      {c.quarryName} × {c.quantity}
                    </Text>
                    {c.participantCount > 1 && (
                      <Text style={text}>{c.participantNames}</Text>
                    )}
                    {c.consumedGrams > 0 && (
                      <Text style={text}>{c.consumedGrams} g consumed</Text>
                    )}
                  </View>
                </View>
                {!!c.notes && <Text style={text}>{c.notes}</Text>}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Edit"
                      variant="secondary"
                      onPress={() =>
                        void run(async () => {
                          const parts = await getCatchConsumption(db, c.id);
                          const grams: Record<number, string> = {};
                          for (const p of parts)
                            grams[p.birdId] = String(p.consumedGrams ?? '');
                          setDraft({
                            id: c.id,
                            species: c.quarrySpeciesId,
                            quantity: c.quantity,
                            notes: c.notes ?? '',
                            ids: parts.map((p) => p.birdId),
                            grams,
                            shared: parts.length > 1,
                          });
                        })
                      }
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button
                      title="Delete"
                      variant="danger"
                      onPress={() =>
                        Alert.alert(
                          c.participantCount > 1
                            ? 'Delete shared catch?'
                            : 'Delete catch?',
                          'This removes the catch and linked consumption for every participating bird.',
                          [
                            { text: 'Cancel' },
                            {
                              text: 'Delete',
                              style: 'destructive',
                              onPress: () =>
                                void run(async () => {
                                  await deleteCatchWithConsumption(db, c.id);
                                  await done();
                                }),
                            },
                          ],
                        )
                      }
                    />
                  </View>
                </View>
              </View>
            ))}
            {sharedKills > 0 && (
              <Text style={text}>Shared kills: {sharedKills}</Text>
            )}
            <Button
              icon={Plus}
              title={catches.length ? 'Add another catch' : 'Add catch'}
              variant="secondary"
              onPress={() =>
                setDraft({
                  species: null,
                  quantity: 1,
                  notes: '',
                  ids: [birdId],
                  grams: {},
                  shared: false,
                })
              }
            />
          </>
        )}
      </View>
    </SectionCard>
  );
}
