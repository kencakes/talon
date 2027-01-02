import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import Button from '../components/ui/Button';
import {
  listFoods,
  saveFood,
  type FoodOption,
  type Unit,
} from '../services/foodSettingsService';
import { providedNames, providedOptions } from '../utils/providedFoods';
export default function FoodSettings({ back }: { back: () => void }) {
  const db = useSQLiteContext();
  const { colors: c } = useTheme();
  const [foods, setFoods] = useState<FoodOption[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  async function load() {
    setBusy(true);
    try {
      const rows = providedOptions(await listFoods(db));
      setFoods(rows);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [db]);
  async function save(name: string, f?: FoodOption, unit?: Unit) {
    if (busy) return;
    setBusy(true);
    try {
      if (f && unit) await saveFood(db, f.id, name, unit);
      else
        await db.runAsync(
          "INSERT INTO foodTypes(name,defaultUnit,isActive) VALUES (?,'grams',1) ON CONFLICT(name) DO UPDATE SET isActive=1",
          name,
        );
      await load();
    } catch {
      Alert.alert('Could not update food. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <ScrollView
      contentContainerStyle={{
        width: '100%',
        maxWidth: 600,
        alignSelf: 'center',
        padding: 20,
        gap: 16,
      }}
    >
      <Button title="Back to Settings" variant="secondary" onPress={back} />
      <Text style={{ fontFamily: fonts.heading, fontSize: 30, color: c.text }}>
        Food types
      </Text>
      <Text
        style={{
          fontFamily: fonts.regular,
          fontSize: 15,
          lineHeight: 22,
          color: c.textSecondary,
        }}
      >
        Choose the default unit for new feedings. Record caught quarry in the
        Hunting section.
      </Text>
      {busy ? (
        <ActivityIndicator color={c.primary} />
      ) : error ? (
        <Button title="Retry" onPress={load} />
      ) : (
        providedNames.map((name) => {
          const f = foods.find((x) => x.name === name);
          return (
            <View
              key={name}
              style={{
                padding: 14,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: c.border,
                gap: 12,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.semiBold,
                  fontSize: 17,
                  color: c.text,
                }}
              >
                {name}
              </Text>
              {!f?.isActive ? (
                <Button title={'Restore ' + name} onPress={() => save(name)} />
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['grams', 'pieces'] as const).map((u) => {
                    const on = f.defaultUnit === u;
                    return (
                      <Pressable
                        key={u}
                        accessibilityRole="radio"
                        accessibilityLabel={name + ' ' + u}
                        accessibilityState={{ checked: on }}
                        disabled={on}
                        onPress={() => save(name, f, u)}
                        style={{
                          flex: 1,
                          minHeight: 46,
                          justifyContent: 'center',
                          alignItems: 'center',
                          backgroundColor: on ? c.primary : c.surface,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: c.border,
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: fonts.semiBold,
                            color: on ? c.primaryForeground : c.primary,
                          }}
                        >
                          {u === 'grams' ? 'Grams' : 'Pieces'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}
