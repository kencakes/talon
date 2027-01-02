import { useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import { format, parseISO } from 'date-fns';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import Button from './ui/Button';
import { useSeason, saveSeason } from '../services/seasonPreference';
import { dayKey, validSeason, type Season } from '../utils/statisticsRange';
const short = (key: string) => format(parseISO(key), 'dd/MM/yyyy');
const inputKey = (text: string) => text.trim().split('/').reverse().join('-');
function useStyles() {
  const { colors: c } = useTheme();
  const title = { fontFamily: fonts.heading, fontSize: 23, color: c.text };
  const body = { fontFamily: fonts.regular, fontSize: 15, color: c.text };
  const muted = {
    ...body,
    fontSize: 14,
    lineHeight: 21,
    color: c.textSecondary,
  };
  const panel = {
    borderWidth: 1,
    borderRadius: 16,
    borderColor: c.border,
    backgroundColor: c.surface,
    padding: 14,
    gap: 12,
  };
  return { c, title, body, muted, panel };
}
export default function SeasonEditor({
  season,
  done,
  cancel,
}: {
  season: Season | null;
  done: () => void;
  cancel: () => void;
}) {
  const { c, title, body, muted, panel } = useStyles();
  const [draft, setDraft] = useState(
    season
      ? { start: short(season.start), end: short(season.end) }
      : { start: '', end: '' },
  );
  function apply() {
    const today = dayKey(new Date());
    const next = { start: inputKey(draft.start), end: inputKey(draft.end) };
    if (!validSeason(next) || next.start > today) {
      Alert.alert(
        'Check your season dates',
        'Use DD/MM/YYYY. Start on or before today and end on or after the start.',
      );
      return;
    }
    try {
      saveSeason(next);
    } catch {
      Alert.alert('Could not save your season. Please try again.');
      return;
    }
    done();
  }
  return (
    <View style={panel}>
      <Text style={title}>Season dates</Text>
      <Text style={muted}>
        Both dates are included. An ongoing season shows records through today.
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
      <Button title="Save season" onPress={apply} />
      <Button title="Cancel" variant="secondary" onPress={cancel} />
    </View>
  );
}
export function SeasonSettings() {
  const { c, title, muted, body } = useStyles();
  const season = useSeason();
  const [editing, edit] = useState(false);
  const section = {
    borderTopWidth: 1,
    borderColor: c.border,
    paddingTop: 18,
    gap: 10,
  };
  function clear() {
    Alert.alert(
      'Clear season dates?',
      'Your daily logs, catches and photos will stay on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear dates',
          onPress: () => {
            try {
              saveSeason(null);
            } catch {
              Alert.alert('Could not clear season dates.');
            }
          },
        },
      ],
    );
  }
  return (
    <>
      <View style={section}>
        <Text style={title}>Hunting season</Text>
        {editing ? (
          <SeasonEditor
            season={season}
            done={() => edit(false)}
            cancel={() => edit(false)}
          />
        ) : (
          <>
            <Text style={body}>
              {season
                ? short(season.start) + ' – ' + short(season.end)
                : 'No season selected'}
            </Text>
            <Text style={muted}>
              These dates apply to the Season filter and PDF reports for both
              birds.
            </Text>
            <Button
              variant="secondary"
              title={season ? 'Change season dates' : 'Choose season dates'}
              onPress={() => edit(true)}
            />
            {season && (
              <Button
                variant="secondary"
                title="Clear season dates"
                onPress={clear}
              />
            )}
          </>
        )}
      </View>
      <View style={section}>
        <Text style={title}>About Talon</Text>
        <Text style={body}>Talon · Falconry journal</Text>
        <Text style={muted}>
          Version {Constants.expoConfig?.version ?? 'unavailable'}
        </Text>
        <Text style={muted}>
          Your journal is stored on this device. A PDF report is a summary and
          cannot restore your records.
        </Text>
      </View>
    </>
  );
}
