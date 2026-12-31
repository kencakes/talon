import { useState, useCallback } from 'react';
import { View, Text, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSQLiteContext } from 'expo-sqlite';
import { NotebookPen } from 'lucide-react-native';
import { useTheme } from '../../hooks/useTheme';
import { useLogDraft } from '../../hooks/useLogDraft';
import { getDailyLogByDate } from '../../services/dailyLogService';
import {
  saveObservations,
  clearObservations,
  type ObservationInput,
} from '../../services/observationService';
import {
  behaviourOptions,
  responsivenessOptions,
  getBehaviourLabel,
  getResponsivenessLabel,
} from '../../constants/observationOptions';
import type { Behaviour, Responsiveness } from '../../types';
import ChoiceSelector from '../ui/ChoiceSelector';
import FormInput from '../ui/FormInput';
import SectionCard from '../ui/SectionCard';
import Button from '../ui/Button';
import InfoRow from '../ui/InfoRow';

const empty: ObservationInput = {
  comments: null,
  behaviour: null,
  responsiveness: null,
};
type Props = {
  birdId: number;
  date: string;
  onBusyChange?: (value: boolean) => void;
};
export default function ObservationsSection({
  birdId,
  date,
  onBusyChange,
}: Props) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [saved, setSaved] = useState<ObservationInput | null>(null);
  const [draft, setDraft] = useState<ObservationInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getDailyLogByDate(db, birdId, date)
        .then((row) => {
          if (active) {
            setSaved({
              behaviour: row?.behaviour ?? null,
              responsiveness: row?.responsiveness ?? null,
              comments: row?.comments ?? null,
            });
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        });
      return () => {
        active = false;
      };
    }, [db, birdId, date, retry]),
  );
  const dirty =
    !!draft &&
    (draft.behaviour !== saved?.behaviour ||
      draft.responsiveness !== saved?.responsiveness ||
      (draft.comments ?? '') !== (saved?.comments ?? ''));
  useLogDraft('observations', dirty);
  const any = !!(saved?.comments || saved?.behaviour || saved?.responsiveness);
  async function write(data: ObservationInput | null) {
    if (busy) return;
    setBusy(true);
    onBusyChange?.(true);
    try {
      if (data) await saveObservations(db, birdId, date, data);
      else await clearObservations(db, birdId, date);
      setSaved(data ?? empty);
      setDraft(null);
    } catch {
      Alert.alert('Could not update observations.');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }
  return (
    <SectionCard title="Observations" icon={NotebookPen}>
      <View style={{ gap: 14 }} pointerEvents={busy ? 'none' : 'auto'}>
        {error && (
          <Button
            title="Retry loading observations"
            onPress={() => setRetry((x) => x + 1)}
          />
        )}
        {draft ? (
          <>
            <ChoiceSelector<Behaviour>
              label="Behaviour"
              options={behaviourOptions}
              value={draft.behaviour}
              onChange={(behaviour) => setDraft({ ...draft, behaviour })}
            />
            <ChoiceSelector<Responsiveness>
              label="Responsiveness"
              options={responsivenessOptions}
              value={draft.responsiveness}
              onChange={(responsiveness) =>
                setDraft({ ...draft, responsiveness })
              }
            />
            <FormInput
              label="General comments"
              multiline
              value={draft.comments ?? ''}
              onChangeText={(comments) => setDraft({ ...draft, comments })}
            />
            <Button
              title="Save observations"
              disabled={!dirty}
              loading={busy}
              onPress={() =>
                void write({
                  ...draft,
                  comments: draft.comments?.trim() || null,
                })
              }
            />
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() =>
                dirty
                  ? Alert.alert(
                      'Discard observations?',
                      'Only unsaved edits will be lost.',
                      [
                        { text: 'Keep editing' },
                        {
                          text: 'Discard',
                          style: 'destructive',
                          onPress: () => setDraft(null),
                        },
                      ],
                    )
                  : setDraft(null)
              }
            />
          </>
        ) : saved ? (
          <>
            {saved.behaviour && (
              <InfoRow
                label="Behaviour"
                value={getBehaviourLabel(saved.behaviour)}
              />
            )}
            {saved.responsiveness && (
              <InfoRow
                label="Responsiveness"
                value={getResponsivenessLabel(saved.responsiveness)}
              />
            )}
            {!!saved.comments && (
              <Text selectable style={{ color: colors.text }}>
                {saved.comments}
              </Text>
            )}
            <Button
              title={any ? 'Edit observations' : 'Add observations'}
              variant="secondary"
              onPress={() => setDraft(saved)}
            />
            {any && (
              <Button
                title="Delete observations"
                variant="danger"
                onPress={() =>
                  Alert.alert(
                    'Delete observations?',
                    'Other records will stay in place.',
                    [
                      { text: 'Cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => void write(null),
                      },
                    ],
                  )
                }
              />
            )}
          </>
        ) : (
          !error && <ActivityIndicator color={colors.primary} />
        )}
      </View>
    </SectionCard>
  );
}
