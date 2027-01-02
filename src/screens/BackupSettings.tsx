import { useState, useRef } from 'react';
import { Alert, Text, View, ScrollView, ActivityIndicator } from 'react-native';
import { reloadAppAsync } from 'expo';
import { useSQLiteContext } from 'expo-sqlite';
import Button from '../components/ui/Button';
import { fonts } from '../theme/typography';
import { useTheme } from '../hooks/useTheme';
import { useSeason } from '../services/seasonPreference';
import type { Backup } from '../services/backupData';
import {
  lastExport,
  recovery,
  exportFile,
  chooseFile,
  restore,
  readRecovery,
} from '../services/backupFiles';
export default function BackupSettings({
  back,
  lock,
}: {
  back: () => void;
  lock: (value: boolean) => void;
}) {
  const db = useSQLiteContext(),
    season = useSeason();
  const { colors: c } = useTheme();
  const [busy, setBusy] = useState(false),
    [last, setLast] = useState(lastExport),
    [pending, preview] = useState<Backup | null>(null);
  const running = useRef(false);
  async function run(task: () => Promise<void>, message: string) {
    if (running.current) return;
    running.current = true;
    lock(true);
    setBusy(true);
    try {
      await task();
    } catch {
      Alert.alert('Backup operation stopped', message);
    } finally {
      running.current = false;
      setBusy(false);
      lock(false);
    }
  }
  const body = {
    fontFamily: fonts.regular,
    color: c.textSecondary,
    fontSize: 15,
    lineHeight: 22,
  };
  const title = { fontFamily: fonts.heading, fontSize: 22, color: c.text };
  const confirm = (b: Backup) =>
    Alert.alert(
      'Replace this journal?',
      'All current records will be replaced. Unsaved edits will be lost. Talon will keep a local copy of the previous saved journal.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace and restore',
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              const ok = await restore(db, b, season);
              preview(null);
              Alert.alert(
                'Journal restored',
                ok
                  ? 'Restart Talon to refresh all screens.'
                  : 'Some preferences could not be restored. Restart Talon and check Settings.',
                [
                  {
                    text: 'Restart',
                    onPress: () => {
                      reloadAppAsync().catch(() =>
                        Alert.alert('Close and reopen Talon.'),
                      );
                    },
                  },
                ],
                { cancelable: false },
              );
            }, 'Restore could not finish. Check available space and the original bird photos.'),
        },
      ],
    );
  return (
    <ScrollView
      contentContainerStyle={{
        padding: 20,
        gap: 16,
        maxWidth: 600,
        width: '100%',
        alignSelf: 'center',
      }}
    >
      <Text style={{ ...title, fontSize: 32 }}>Backups</Text>
      {busy ? (
        <>
          <ActivityIndicator color={c.primary} />
          <Text style={body}>Keep Talon open while it works.</Text>
        </>
      ) : pending ? (
        <>
          <Text style={title}>Review backup</Text>
          <Text style={body}>{new Date(pending.created).toLocaleString()}</Text>
          <Text style={body}>
            {pending.records.birds.map((b) => b.name).join(' · ')}
          </Text>
          <Text style={body}>
            {pending.records.dailyLogs.length} daily logs ·{' '}
            {pending.records.weighings.length} weighings ·{' '}
            {Object.keys(pending.photos).length} photos
          </Text>
          <Text style={body}>
            Restoring replaces this journal and its preferences. Only restore
            files you trust.
          </Text>
          <Button
            title="Restore this backup"
            variant="danger"
            onPress={() => confirm(pending)}
          />
          <Button
            title="Cancel"
            variant="secondary"
            onPress={() => preview(null)}
          />
        </>
      ) : (
        <>
          <Text style={body}>
            Last verified export ·{' '}
            {last ? new Date(last).toLocaleString() : 'Never'}
          </Text>
          <Text style={body}>
            Save your journal, bird photos and settings to a folder you choose.
            The JSON file is unencrypted and includes private notes and
            identification numbers. Keep a copy somewhere private outside this
            phone.
          </Text>
          <Button
            title="Export backup"
            onPress={() =>
              void run(async () => {
                const date = await exportFile(db, season);
                if (date) {
                  setLast(date);
                  Alert.alert('Backup saved and verified');
                }
              }, 'Check the selected folder, free space and access to bird photos. Discard any incomplete file.')
            }
          />
          <View style={{ height: 1, backgroundColor: c.border }} />
          <Text style={title}>Restore journal</Text>
          <Text style={body}>
            Choose a Talon JSON backup to review its contents before replacing
            any records.
          </Text>
          <Button
            title="Choose backup file"
            variant="secondary"
            onPress={() =>
              void run(
                async () => preview(await chooseFile()),
                'Choose a complete Talon backup from this version. No records were changed.',
              )
            }
          />
          {recovery() && (
            <>
              <Text style={body}>
                The previous journal is kept on this phone until your next
                successful restore or app removal.
              </Text>
              <Button
                title="Review previous journal"
                variant="secondary"
                onPress={() =>
                  void run(
                    async () => preview(await readRecovery()),
                    'The local recovery copy could not be read.',
                  )
                }
              />
            </>
          )}
          <Button title="Back to Settings" variant="secondary" onPress={back} />
        </>
      )}
    </ScrollView>
  );
}
