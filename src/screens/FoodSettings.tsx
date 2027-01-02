import { useEffect, useState, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import Button from '../components/ui/Button';
import {
  listFoods,
  saveFood,
  setFoodActive,
  cleanName,
  type FoodOption,
  type Unit,
} from '../services/foodSettingsService';

export default function FoodSettings({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const { colors: c } = useTheme();
  const [list, update] = useState<FoodOption[] | null>(null);
  const [error, fail] = useState(false);
  const [edit, setEdit] = useState<FoodOption | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<Unit>('grams');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  async function load() {
    fail(false);
    try {
      update(await listFoods(db));
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    void load();
  }, [db]);
  function form(f: FoodOption | null) {
    setEdit(f);
    setName(f?.name ?? '');
    setUnit(f?.defaultUnit ?? 'grams');
    scroll.current?.scrollTo({ y: 0, animated: true });
  }
  async function run(action: () => Promise<void>, reset = false) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action();
      if (reset) form(null);
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : '';
      Alert.alert(
        'Could not save food',
        /^(This food|Use a name)/.test(msg) ? msg : 'Please try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function save() {
    const commit = () =>
      void run(() => saveFood(db, edit?.id ?? null, name, unit), true);
    if (edit?.uses && cleanName(name) !== edit.name && cleanName(name)) {
      Alert.alert(
        'Rename ' + edit.name + '?',
        'This changes the name shown on ' +
          edit.uses +
          ' saved feeding record(s). To log a different food, add it separately.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Rename', onPress: commit },
        ],
      );
    } else commit();
  }
  function toggle(f: FoodOption) {
    const commit = () =>
      void run(() => setFoodActive(db, f.id, !f.isActive), edit?.id === f.id);
    if (f.isActive)
      Alert.alert(
        'Archive ' + f.name + '?',
        'Saved feedings stay in your log. You can restore this food at any time.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Archive', onPress: commit },
        ],
      );
    else commit();
  }
  const body = {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: c.textSecondary,
    lineHeight: 20,
  };
  const bold = { fontFamily: fonts.semiBold, fontSize: 15, color: c.primary };
  const heading = { fontFamily: fonts.heading, fontSize: 22, color: c.text };
  const link = (text: string, action: () => void, label = text) => (
    <Pressable
      disabled={busy}
      onPress={action}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
    >
      <Text style={bold}>{text}</Text>
    </Pressable>
  );
  return (
    <ScrollView
      ref={scroll}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        paddingHorizontal: 20,
        paddingBottom: 50,
        gap: 14,
      }}
    >
      <View style={{ alignItems: 'flex-start' }}>
        {link('‹  Settings', back)}
      </View>
      <Text accessibilityRole="header" style={{ ...heading, fontSize: 32 }}>
        Food types
      </Text>
      {error ? (
        <Button title="Retry loading foods" onPress={load} />
      ) : !list ? (
        <ActivityIndicator color={c.primary} />
      ) : (
        <>
          <View
            style={{
              gap: 12,
              padding: 16,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text style={heading}>{edit ? 'Edit food' : 'Add food'}</Text>
            <TextInput
              accessibilityLabel="Food name"
              editable={!busy}
              value={name}
              onChangeText={setName}
              placeholder="Food name"
              placeholderTextColor={c.textSecondary}
              maxLength={60}
              style={{
                borderColor: c.border,
                borderWidth: 1,
                borderRadius: 12,
                padding: 14,
                color: c.text,
                fontFamily: fonts.regular,
                fontSize: 16,
              }}
            />
            <Text style={body}>Default unit for new feedings</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['grams', 'pieces'] as const).map((u) => (
                <Pressable
                  key={u}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: u === unit }}
                  disabled={busy}
                  onPress={() => setUnit(u)}
                  style={{
                    flex: 1,
                    minHeight: 46,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: u === unit ? c.primary : c.surface,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: c.border,
                  }}
                >
                  <Text
                    style={{
                      ...bold,
                      color: u === unit ? c.primaryForeground : c.primary,
                    }}
                  >
                    {u === 'grams' ? 'Grams' : 'Pieces'}
                  </Text>
                </Pressable>
              ))}
            </View>
            {busy ? (
              <ActivityIndicator color={c.primary} />
            ) : (
              <Button
                title={edit ? 'Save changes' : 'Add food'}
                onPress={save}
              />
            )}
            {edit && link('Cancel editing', () => form(null))}
          </View>
          {[1, 0].map((active) => {
            const items = list.filter((f) => f.isActive === active);
            return (
              <View key={active} style={{ gap: 6 }}>
                <Text style={heading}>
                  {active ? 'Active' : 'Archived'} · {items.length}
                </Text>
                {!items.length && (
                  <Text style={body}>
                    {active
                      ? 'Add a food or restore one below.'
                      : 'No archived foods.'}
                  </Text>
                )}
                {items.map((f) => (
                  <View
                    key={f.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      borderBottomWidth: 1,
                      borderColor: c.border,
                      paddingVertical: 9,
                      gap: 8,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 100 }}>
                      <Text style={{ ...bold, color: c.text }}>{f.name}</Text>
                      <Text style={body}>
                        {f.defaultUnit} · {f.uses}{' '}
                        {f.uses === 1 ? 'entry' : 'entries'}
                      </Text>
                    </View>
                    {active === 1 &&
                      link('Edit', () => form(f), 'Edit ' + f.name)}
                    {link(
                      active ? 'Archive' : 'Restore',
                      () => toggle(f),
                      (active ? 'Archive ' : 'Restore ') + f.name,
                    )}
                  </View>
                ))}
              </View>
            );
          })}
        </>
      )}
    </ScrollView>
  );
}
