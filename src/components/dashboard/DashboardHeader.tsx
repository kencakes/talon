import { useState } from 'react';
import AppearanceSettings from '../../screens/AppearanceSettings';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Settings } from 'lucide-react-native';
import { format, parseISO } from 'date-fns';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';

type Props = {
  date: string;
  onSettingsPress: () => void;
};

export default function DashboardHeader({ date }: Props) {
  const [visible, setVisible] = useState(false);
  const { colors, isDark } = useTheme();

  const rule = [styles.rule, { backgroundColor: isDark ? '#D8A582' : '#A5785C' }];
  return (
    <View style={styles.header}>
      <View style={styles.artFrame}>
        <Image
          accessible={false}
          source={require('../../../assets/illustrations/talon-header.png')}
          resizeMode="contain"
          style={styles.art}
        />
      </View>
      <View style={styles.titleRow}>
        <View style={rule} />
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.primary }]}
        >
          Talon
        </Text>
        <View style={rule} />
      </View>
      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {format(parseISO(date), 'EEEE, d MMMM yyyy').toUpperCase()}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={() => setVisible(true)}
        style={({ pressed }) => [
          styles.settings,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        <Settings size={20} color={colors.primary} strokeWidth={1.7} />
      </Pressable>
      <AppearanceSettings visible={visible} close={() => setVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  artFrame: { width: '100%', maxWidth: 315, height: 105, overflow: 'hidden' },
  art: { width: '100%', height: '100%' },
  titleRow: {
    marginTop: -21,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    maxWidth: '100%',
  },
  rule: { width: 30, height: 0.75, flexShrink: 1 },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 44,
    letterSpacing: -1,
    textAlign: 'center',
  },
  date: {
    marginTop: 4,
    fontFamily: fonts.medium,
    fontSize: 11,
    letterSpacing: 1.4,
    textAlign: 'center',
  },
  settings: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
