import { useState } from "react";

import { View, Text, Pressable, StyleSheet } from "react-native";

import {
  Bell,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Scale,
  Drumstick,
  Target,
  Pill,
  CircleCheck,
  type LucideIcon,
} from "lucide-react-native";

import type { DashboardReminder, ReminderType } from "../../types/dashboard";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  reminders: DashboardReminder[];

  onReminderPress: (reminder: DashboardReminder) => void;
};

const icons: Record<ReminderType, LucideIcon> = {
  weighing: Scale,
  feeding: Drumstick,
  hunting: Target,
  deworming: Pill,
};

export default function DashboardReminders({
  reminders,
  onReminderPress,
}: Props) {
  const { colors } = useTheme();

  const [expanded, setExpanded] = useState(false);

  const hasUrgent = reminders.some(
    (reminder) => reminder.priority === "urgent",
  );

  const importantReminders = reminders.filter(
    (reminder) => reminder.priority !== "normal",
  );

  const visibleReminders = expanded
    ? reminders
    : importantReminders.slice(0, 2);

  const ToggleIcon = expanded ? ChevronUp : ChevronDown;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Toggle reminders"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((previous) => !previous)}
        style={styles.header}
      >
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: hasUrgent
                ? colors.dangerLight
                : colors.primaryLight,
            },
          ]}
        >
          <Bell
            size={19}
            strokeWidth={1.7}
            color={hasUrgent ? colors.danger : colors.primary}
          />
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Reminders</Text>

        {reminders.length > 0 && (
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor: hasUrgent
                  ? colors.dangerLight
                  : colors.surfaceSecondary,
              },
            ]}
          >
            <Text
              style={[
                styles.countText,
                {
                  color: hasUrgent ? colors.danger : colors.textSecondary,
                },
              ]}
            >
              {reminders.length}
            </Text>
          </View>
        )}

        {reminders.length > 0 && (
          <ToggleIcon size={20} color={colors.textSecondary} />
        )}
      </Pressable>

      {reminders.length === 0 && (
        <View style={styles.emptyState}>
          <CircleCheck size={18} color={colors.success} />

          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Everything is up to date.
          </Text>
        </View>
      )}

      {visibleReminders.map((reminder) => {
        const Icon = icons[reminder.type];

        const iconColor =
          reminder.priority === "urgent"
            ? colors.danger
            : reminder.priority === "warning"
              ? colors.warning
              : colors.primary;

        const iconBackground =
          reminder.priority === "urgent"
            ? colors.dangerLight
            : reminder.priority === "warning"
              ? colors.warningLight
              : colors.primaryLight;

        return (
          <Pressable
            key={reminder.id}
            accessibilityRole="button"
            accessibilityLabel={reminder.title}
            onPress={() => onReminderPress(reminder)}
            style={({ pressed }) => [
              styles.reminder,
              {
                borderTopColor: colors.divider,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: iconBackground,
                },
              ]}
            >
              <Icon size={18} strokeWidth={1.7} color={iconColor} />
            </View>

            <View style={styles.details}>
              <Text style={[styles.reminderTitle, { color: colors.text }]}>
                {reminder.title}
              </Text>

              <Text
                style={[
                  styles.description,
                  {
                    color:
                      reminder.priority === "urgent"
                        ? colors.danger
                        : colors.textSecondary,
                  },
                ]}
              >
                {reminder.description}
              </Text>
            </View>

            <ChevronRight size={18} color={colors.textMuted} />
          </Pressable>
        );
      })}

      {!expanded && reminders.length > visibleReminders.length && (
        <Pressable
          onPress={() => setExpanded(true)}
          style={styles.expandButton}
        >
          <Text style={[styles.expandText, { color: colors.textSecondary }]}>
            {visibleReminders.length === 0
              ? `View all ${reminders.length} reminders`
              : `View ${reminders.length - visibleReminders.length} more`}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },

  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },

  countBadge: {
    minWidth: 26,
    height: 26,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xs,
  },

  countText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.sm,
  },

  reminder: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },

  details: {
    flex: 1,
    gap: spacing.xxs,
  },

  reminderTitle: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  description: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 19,
  },

  emptyState: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingBottom: spacing.md,
  },

  emptyText: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },

  expandButton: {
    paddingBottom: spacing.md,
  },

  expandText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
