import { useState } from "react";

import { View, Text, Pressable, StyleSheet, Platform } from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Check,
} from "lucide-react-native";

import { format, parseISO } from "date-fns";

import {
  getTodayDate,
  getPreviousDate,
  getNextDate,
  getRelativeDateLabel,
  formatDisplayDate,
} from "../../utils/dateTime";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  date: string;
  onChange: (date: string) => void;
  disabled?: boolean;
};

export default function DateSelector({
  date,
  onChange,
  disabled = false,
}: Props) {
  const { colors, isDark } = useTheme();

  const [showPicker, setShowPicker] = useState(false);

  const [draftDate, setDraftDate] = useState(parseISO(date));

  const today = getTodayDate();

  const isCurrentDay = date === today;

  function openPicker() {
    setDraftDate(parseISO(date));
    setShowPicker(true);
  }

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.selector,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {/* Previous day */}

        <Pressable
          accessibilityLabel="Previous day"
          disabled={disabled}
          hitSlop={8}
          onPress={() => onChange(getPreviousDate(date))}
          style={styles.arrow}
        >
          <ChevronLeft size={24} color={colors.primary} />
        </Pressable>

        {/* Current date */}

        <Pressable
          accessibilityLabel="Select date"
          disabled={disabled}
          onPress={openPicker}
          style={styles.dateContent}
        >
          <View style={styles.dateHeading}>
            <CalendarDays size={17} strokeWidth={1.7} color={colors.primary} />

            <Text style={[styles.relativeDate, { color: colors.primary }]}>
              {getRelativeDateLabel(date)}
            </Text>
          </View>

          <Text style={[styles.date, { color: colors.textSecondary }]}>
            {formatDisplayDate(date)}
          </Text>
        </Pressable>

        {/* Next day */}

        <Pressable
          accessibilityLabel="Next day"
          disabled={isCurrentDay || disabled}
          hitSlop={8}
          onPress={() => onChange(getNextDate(date))}
          style={[
            styles.arrow,
            {
              opacity: isCurrentDay ? 0.25 : 1,
            },
          ]}
        >
          <ChevronRight size={24} color={colors.primary} />
        </Pressable>
      </View>

      {/* Native calendar */}

      {showPicker && (
        <DateTimePicker
          value={draftDate}
          mode="date"
          maximumDate={new Date()}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          themeVariant={isDark ? "dark" : "light"}
          onChange={(event, selectedDate) => {
            if (Platform.OS === "android") {
              setShowPicker(false);
            }

            if (event.type === "set" && selectedDate) {
              if (Platform.OS === "ios") {
                setDraftDate(selectedDate);
              } else {
                onChange(format(selectedDate, "yyyy-MM-dd"));
              }
            }
          }}
        />
      )}

      {showPicker && Platform.OS === "ios" && (
        <Pressable
          onPress={() => {
            onChange(format(draftDate, "yyyy-MM-dd"));

            setShowPicker(false);
          }}
          style={styles.todayButton}
        >
          <Check size={16} color={colors.primary} />

          <Text style={[styles.todayText, { color: colors.primary }]}>
            Done
          </Text>
        </Pressable>
      )}

      {!isCurrentDay && (
        <Pressable
          disabled={disabled}
          onPress={() => onChange(today)}
          style={styles.todayButton}
        >
          <Text style={[styles.todayText, { color: colors.primary }]}>
            Back to today
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },

  selector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },

  arrow: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },

  dateContent: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xxs,
  },

  dateHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  relativeDate: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },

  date: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },

  todayButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xs,
  },

  todayText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
