import BackupSettings from './BackupSettings';
import { SeasonSettings } from '../components/SeasonEditor';
import QuarrySettings from './QuarrySettings';
import FoodSettings from './FoodSettings';
import Button from '../components/ui/Button';
import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  ChevronLeft,
  MonitorSmartphone,
  Moon,
  Sun,
} from 'lucide-react-native';
import { useTheme } from '../hooks/useTheme';
import { fonts } from '../theme/typography';
import {
  preference,
  savePreference,
  type Preference,
} from '../services/appearancePreference';

const choices = [
  {
    id: 'system',
    label: 'System',
    note: 'Follow your phone’s appearance.',
    Icon: MonitorSmartphone,
  },
  {
    id: 'light',
    label: 'Light',
    note: 'Keep the light palette all day.',
    Icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark',
    note: 'Keep the dark palette all day.',
    Icon: Moon,
  },
] as const;

export default function AppearanceSettings({
  visible,
  close,
}: {
  visible: boolean;
  close: () => void;
}) {
  const { colors: c, isDark } = useTheme();
  const [locked, lock] = useState(false);
  const [page, setPage] = useState<'main' | 'foods' | 'quarry' | 'backup'>(
    'main',
  );
  const [selected, setSelected] = useState(preference);
  function select(mode: Preference) {
    try {
      savePreference(mode);
      setSelected(mode);
    } catch {
      Alert.alert(
        'Appearance could not be saved',
        'Your previous setting has been kept. Please try again.',
      );
    }
  }
  const small = {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    color: c.textSecondary,
  };
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={
        locked ? () => {} : page !== 'main' ? () => setPage('main') : close
      }
      onShow={() => setSelected(preference())}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: c.surface }}>
        {page === 'backup' ? (
          <BackupSettings
            lock={lock}
            back={() => {
              setSelected(preference());
              setPage('main');
            }}
          />
        ) : page === 'quarry' ? (
          <QuarrySettings back={() => setPage('main')} />
        ) : page === 'foods' ? (
          <FoodSettings back={() => setPage('main')} />
        ) : (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              width: '100%',
              maxWidth: 600,
              alignSelf: 'center',
              paddingHorizontal: 22,
              paddingBottom: 40,
              gap: 16,
            }}
          >
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Back to dashboard"
              style={{
                alignSelf: 'flex-start',
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 48,
                gap: 4,
              }}
            >
              <ChevronLeft size={20} color={c.primary} />
              <Text
                style={{
                  fontFamily: fonts.semiBold,
                  fontSize: 16,
                  color: c.primary,
                }}
              >
                Home
              </Text>
            </Pressable>
            <Text
              accessibilityRole="header"
              style={{
                fontFamily: fonts.headingBold,
                fontSize: 36,
                color: c.primary,
              }}
            >
              Settings
            </Text>
            <View style={{ gap: 6 }}>
              <Text
                accessibilityRole="header"
                style={{
                  fontFamily: fonts.heading,
                  fontSize: 23,
                  color: c.text,
                }}
              >
                Appearance
              </Text>
              <Text style={small}>Choose how Talon looks on this phone.</Text>
            </View>
            <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
              {choices.map(({ id, label, note, Icon }) => {
                const active = id === selected;
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={label + '. ' + note}
                    onPress={() => select(id)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      padding: 16,
                      borderWidth: 1,
                      borderRadius: 18,
                      borderColor: active ? c.primary : c.border,
                      backgroundColor: active ? c.primaryLight : c.surface,
                      opacity: pressed ? 0.75 : 1,
                    })}
                  >
                    <Icon size={23} color={c.primary} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text
                        style={{
                          fontFamily: fonts.semiBold,
                          fontSize: 17,
                          color: c.text,
                        }}
                      >
                        {label}
                      </Text>
                      <Text style={small}>{note}</Text>
                    </View>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? c.primary : c.border,
                        backgroundColor: active ? c.primary : c.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {active && (
                        <Check size={16} color={c.primaryForeground} />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
            <Text accessibilityLiveRegion="polite" style={small}>
              Current appearance · {isDark ? 'Dark' : 'Light'}
            </Text>
            <View
              style={{
                borderTopWidth: 1,
                borderColor: c.border,
                paddingTop: 18,
                gap: 8,
              }}
            >
              <Text
                style={{
                  fontFamily: fonts.heading,
                  fontSize: 23,
                  color: c.text,
                }}
              >
                Daily log
              </Text>
              <Text style={small}>
                Manage the foods and quarry species in your daily log.
              </Text>
              <Button
                title="Manage food types"
                variant="secondary"
                onPress={() => setPage('foods')}
              />
              <Button
                title="Manage quarry species"
                variant="secondary"
                onPress={() => setPage('quarry')}
              />
            </View>
            <Button
              title="Backups and restore"
              variant="secondary"
              onPress={() => setPage('backup')}
            />
            <SeasonSettings />
          </ScrollView>
        )}
      </SafeAreaView>
    </Modal>
  );
}
