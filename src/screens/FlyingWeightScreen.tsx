import { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { useSQLiteContext } from "expo-sqlite";

import DateTimePicker from "@react-native-community/datetimepicker";

import { format, parseISO } from "date-fns";

import {
  Scale,
  Plus,
  History,
  CalendarDays,
  Save,
  Check,
  Feather,
} from "lucide-react-native";

import type { RootStackParamList } from "../navigation/types";

import Screen from "../components/ui/Screen";
import SectionCard from "../components/ui/SectionCard";
import FormInput from "../components/ui/FormInput";
import Button from "../components/ui/Button";

import { useTheme } from "../hooks/useTheme";

import { useFlyingWeights } from "../hooks/useFlyingWeights";

import { addFlyingWeight } from "../services/birdService";

import { formatWeight, formatWeightDifference } from "../utils/formatWeight";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = NativeStackScreenProps<RootStackParamList, "FlyingWeight">;

export default function FlyingWeightScreen({ route }: Props) {
  const { birdId, birdName } = route.params;

  const db = useSQLiteContext();

  const { colors, isDark } = useTheme();

  const {
    currentWeight,
    previousWeights,
    latestWeighing,
    difference,
    loading,
    error,
    refresh,
  } = useFlyingWeights(birdId);

  const [showForm, setShowForm] = useState(false);

  const [weight, setWeight] = useState("");

  const [notes, setNotes] = useState("");

  const [date, setDate] = useState(new Date());

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [saving, setSaving] = useState(false);

  function resetForm() {
    setWeight("");
    setNotes("");
    setDate(new Date());
    setShowDatePicker(false);
    setShowForm(false);
  }

  async function handleSave() {
    const normalizedWeight = weight.trim().replace(",", ".");

    const parsedWeight = Number(normalizedWeight);

    if (
      !/^\d+(\.\d+)?$/.test(normalizedWeight) ||
      !Number.isFinite(parsedWeight) ||
      parsedWeight <= 0
    ) {
      Alert.alert("Invalid weight", "Please enter a valid weight in grams.");

      return;
    }

    const startDate = format(date, "yyyy-MM-dd");

    if (currentWeight && startDate < currentWeight.startDate) {
      Alert.alert(
        "Invalid date",
        "Please select a date on or after the current flying weight record.",
      );

      return;
    }

    try {
      setSaving(true);

      await addFlyingWeight(db, {
        birdId,
        weight: parsedWeight,
        startDate,
        endDate: null,
        notes: notes.trim() || null,
      });

      resetForm();

      await refresh();
    } catch (error) {
      console.error(error);

      Alert.alert("Unable to save", "Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.container}>
          <Text style={{ color: colors.danger }}>{error}</Text>

          <Button title="Try again" onPress={refresh} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.container}>
        {/* Bird name */}

        <View style={styles.birdHeader}>
          <Feather size={24} color={colors.primary} strokeWidth={1.6} />

          <Text style={[styles.birdName, { color: colors.primary }]}>
            {birdName}
          </Text>
        </View>

        {/* Current flying weight */}

        <View style={[styles.summaryCard, { backgroundColor: colors.primary }]}>
          <View style={styles.summaryHeader}>
            <Scale
              size={22}
              color={colors.primaryForeground}
              strokeWidth={1.6}
            />

            <Text
              style={[
                styles.summaryLabel,
                {
                  color: colors.primaryForeground,
                },
              ]}
            >
              CURRENT FLYING WEIGHT
            </Text>
          </View>

          <Text
            style={[
              styles.currentWeight,
              {
                color: colors.primaryForeground,
              },
            ]}
          >
            {formatWeight(currentWeight?.weight)}
          </Text>

          <Text
            style={[
              styles.summaryDate,
              {
                color: colors.primaryForeground,
              },
            ]}
          >
            {currentWeight
              ? `Since ${format(
                  parseISO(currentWeight.startDate),
                  "d MMMM yyyy",
                )}`
              : "No flying weight recorded yet"}
          </Text>

          <View
            style={[
              styles.divider,
              {
                backgroundColor: colors.primaryForeground,
              },
            ]}
          />

          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text
                style={[
                  styles.metricLabel,
                  {
                    color: colors.primaryForeground,
                  },
                ]}
              >
                Latest weight
              </Text>

              <Text
                style={[
                  styles.metricValue,
                  {
                    color: colors.primaryForeground,
                  },
                ]}
              >
                {formatWeight(latestWeighing?.weight)}
              </Text>

              {latestWeighing && (
                <Text
                  style={[
                    styles.metricDate,
                    {
                      color: colors.primaryForeground,
                    },
                  ]}
                >
                  {format(parseISO(latestWeighing.date), "d MMM yyyy")}
                </Text>
              )}
            </View>

            <View style={styles.metric}>
              <Text
                style={[
                  styles.metricLabel,
                  {
                    color: colors.primaryForeground,
                  },
                ]}
              >
                Difference
              </Text>

              <Text
                style={[
                  styles.metricValue,
                  {
                    color: colors.primaryForeground,
                  },
                ]}
              >
                {formatWeightDifference(difference)}
              </Text>
            </View>
          </View>
        </View>

        {/* Current notes */}

        {currentWeight?.notes && (
          <View
            style={[
              styles.notesCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.notesLabel, { color: colors.text }]}>
              Current weight notes
            </Text>

            <Text style={[styles.body, { color: colors.textSecondary }]}>
              {currentWeight.notes}
            </Text>
          </View>
        )}

        {/* Add flying weight */}

        {!showForm && (
          <Button
            title={
              currentWeight ? "Add new flying weight" : "Set flying weight"
            }
            icon={Plus}
            onPress={() => setShowForm(true)}
          />
        )}

        {showForm && (
          <SectionCard title="New flying weight" icon={Scale}>
            <View style={styles.form}>
              <FormInput
                label="Flying weight (g)"
                placeholder="Enter weight in grams"
                keyboardType="decimal-pad"
                value={weight}
                onChangeText={setWeight}
              />

              <View style={styles.dateContainer}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Start date
                </Text>

                <Pressable
                  onPress={() => setShowDatePicker(true)}
                  style={[
                    styles.dateButton,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <CalendarDays size={20} color={colors.primary} />

                  <Text style={[styles.body, { color: colors.text }]}>
                    {format(date, "d MMMM yyyy")}
                  </Text>
                </Pressable>

                {showDatePicker && (
                  <DateTimePicker
                    value={date}
                    mode="date"
                    maximumDate={new Date()}
                    minimumDate={
                      currentWeight
                        ? parseISO(currentWeight.startDate)
                        : undefined
                    }
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    themeVariant={isDark ? "dark" : "light"}
                    onChange={(event, selected) => {
                      if (Platform.OS === "android") {
                        setShowDatePicker(false);
                      }

                      if (event.type === "set" && selected) {
                        setDate(selected);
                      }
                    }}
                  />
                )}

                {showDatePicker && Platform.OS === "ios" && (
                  <Button
                    title="Done"
                    icon={Check}
                    variant="secondary"
                    onPress={() => setShowDatePicker(false)}
                  />
                )}
              </View>

              <FormInput
                label="Notes (optional)"
                placeholder="Reason for adjustment or observations..."
                value={notes}
                onChangeText={setNotes}
                multiline
              />

              <Button
                title="Save flying weight"
                icon={Save}
                onPress={handleSave}
                loading={saving}
                disabled={!weight.trim()}
              />

              <Button
                title="Cancel"
                variant="secondary"
                onPress={resetForm}
                disabled={saving}
              />
            </View>
          </SectionCard>
        )}

        {/* Historical records */}

        <SectionCard title="Weight history" icon={History}>
          {previousWeights.length === 0 ? (
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              Previous flying weights will appear here.
            </Text>
          ) : (
            previousWeights.map((record, index) => (
              <View key={record.id} style={styles.historyRow}>
                <View style={styles.timeline}>
                  <View
                    style={[
                      styles.timelineDot,
                      {
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />

                  {index < previousWeights.length - 1 && (
                    <View
                      style={[
                        styles.timelineLine,
                        {
                          backgroundColor: colors.border,
                        },
                      ]}
                    />
                  )}
                </View>

                <View style={styles.historyContent}>
                  <Text
                    style={[styles.historyWeight, { color: colors.primary }]}
                  >
                    {formatWeight(record.weight)}
                  </Text>

                  <Text
                    style={[
                      styles.historyDate,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {format(parseISO(record.startDate), "d MMM yyyy")}

                    {record.endDate &&
                      ` — ${format(parseISO(record.endDate), "d MMM yyyy")}`}
                  </Text>

                  {record.notes && (
                    <Text
                      style={[
                        styles.historyNotes,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {record.notes}
                    </Text>
                  )}
                </View>
              </View>
            ))
          )}
        </SectionCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },

  loader: {
    marginTop: spacing.xxxl,
  },

  birdHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  birdName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  summaryCard: {
    padding: spacing.xl,
    borderRadius: radius.xl,
  },

  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  summaryLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    letterSpacing: 1.5,
    opacity: 0.85,
  },

  currentWeight: {
    fontFamily: fonts.heading,
    fontSize: 46,
    marginTop: spacing.md,
  },

  summaryDate: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    marginTop: spacing.xxs,
    opacity: 0.8,
  },

  divider: {
    height: 1,
    opacity: 0.2,
    marginVertical: spacing.xl,
  },

  metrics: {
    flexDirection: "row",
    gap: spacing.md,
  },

  metric: {
    flex: 1,
    gap: spacing.xxs,
  },

  metricLabel: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    opacity: 0.8,
  },

  metricValue: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.xl,
  },

  metricDate: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.xs,
    opacity: 0.75,
  },

  notesCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.xs,
  },

  notesLabel: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },

  form: {
    gap: spacing.lg,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 22,
  },

  dateContainer: {
    gap: spacing.xs,
  },

  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },

  historyRow: {
    flexDirection: "row",
    gap: spacing.md,
  },

  timeline: {
    alignItems: "center",
    width: 14,
  },

  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 9,
  },

  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: spacing.xxs,
  },

  historyContent: {
    flex: 1,
    paddingBottom: spacing.xl,
    gap: spacing.xxs,
  },

  historyWeight: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },

  historyDate: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  historyNotes: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 20,
    marginTop: spacing.xs,
  },
});
