import { useState } from "react";

import { View, Text, Pressable, StyleSheet, Platform } from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import { Clock, Check } from "lucide-react-native";

import { timeToDate, dateToTime } from "../../utils/dateTime";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  label: string;
  value: string;
  onChange: (time: string) => void;
  disabled?: boolean;
};

export default function TimeInput({
  label,
  value,
  onChange,
  disabled = false,
}: Props) {
  const { colors, isDark } = useTheme();

  const [showPicker, setShowPicker] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={() => setShowPicker(true)}
        style={[
          styles.input,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
          },
        ]}
      >
        <Clock size={19} strokeWidth={1.7} color={colors.primary} />

        <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      </Pressable>

      {showPicker && (
        <DateTimePicker
          value={timeToDate(value)}
          mode="time"
          is24Hour
          display={Platform.OS === "ios" ? "spinner" : "default"}
          themeVariant={isDark ? "dark" : "light"}
          onChange={(event, selectedTime) => {
            if (Platform.OS === "android") {
              setShowPicker(false);
            }

            if (event.type === "set" && selectedTime) {
              onChange(dateToTime(selectedTime));
            }
          }}
        />
      )}

      {showPicker && Platform.OS === "ios" && (
        <Pressable
          onPress={() => setShowPicker(false)}
          style={styles.doneButton}
        >
          <Check size={17} color={colors.primary} />

          <Text style={[styles.doneText, { color: colors.primary }]}>Done</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  input: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },

  value: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
  },

  doneButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    padding: spacing.xs,
  },

  doneText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
