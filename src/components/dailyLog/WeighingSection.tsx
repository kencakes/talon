import { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Keyboard,
} from "react-native";

import { useSQLiteContext } from "expo-sqlite";

import { Scale, Save, Plus, Pencil, Trash2, Clock } from "lucide-react-native";

import type { Weighing } from "../../types";

import SectionCard from "../ui/SectionCard";
import FormInput from "../ui/FormInput";
import TimeInput from "../ui/TimeInput";
import Button from "../ui/Button";

import { useTheme } from "../../hooks/useTheme";

import {
  saveWeighingForDate,
  updateWeighing,
  deleteWeighing,
} from "../../services/weighingService";

import { formatWeight, formatWeightDifference } from "../../utils/formatWeight";

import { getCurrentTime } from "../../utils/dateTime";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  birdId: number;
  date: string;
  weighings: Weighing[];
  yesterdayWeight: number | null;
  flyingWeight: number | null;
  onSaved: () => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
};

export default function WeighingSection({
  birdId,
  date,
  weighings,
  yesterdayWeight,
  flyingWeight,
  onSaved,
  onBusyChange,
}: Props) {
  const db = useSQLiteContext();

  const { colors } = useTheme();

  const [weight, setWeight] = useState("");

  const [time, setTime] = useState(getCurrentTime);

  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [showForm, setShowForm] = useState(weighings.length === 0);

  const normalizedWeight = weight.trim().replace(",", ".");

  const parsedWeight = Number(normalizedWeight);

  const validWeight =
    /^\d+(\.\d+)?$/.test(normalizedWeight) &&
    Number.isFinite(parsedWeight) &&
    parsedWeight > 0;

  const comparisonWeight =
    showForm && validWeight ? parsedWeight : (weighings[0]?.weight ?? null);

  const yesterdayDifference =
    comparisonWeight !== null && yesterdayWeight !== null
      ? comparisonWeight - yesterdayWeight
      : null;

  const flyingDifference =
    comparisonWeight !== null && flyingWeight !== null
      ? comparisonWeight - flyingWeight
      : null;

  function resetForm() {
    setWeight("");
    setTime(getCurrentTime());
    setNotes("");
    setEditingId(null);
    setShowForm(false);
  }

  function handleNewWeighing() {
    resetForm();
    setShowForm(true);
  }

  function handleEdit(record: Weighing) {
    setWeight(String(record.weight));
    setTime(record.time);
    setNotes(record.notes ?? "");
    setEditingId(record.id);
    setShowForm(true);
  }

  async function handleSave() {
    if (saving) {
      return;
    }

    if (!validWeight) {
      Alert.alert("Invalid weight", "Please enter a valid weight in grams.");

      return;
    }

    Keyboard.dismiss();

    try {
      setSaving(true);
      onBusyChange?.(true);

      if (editingId !== null) {
        await updateWeighing(db, editingId, {
          weight: parsedWeight,
          time,
          notes: notes.trim() || null,
        });
      } else {
        await saveWeighingForDate(
          db,
          birdId,
          date,
          time,
          parsedWeight,
          notes.trim() || null,
        );
      }

      resetForm();

      await onSaved();
    } catch (error) {
      console.error("Failed to save weighing:", error);

      Alert.alert(
        "Unable to save weighing",
        "Please check your information and try again.",
      );
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  function handleDelete(record: Weighing) {
    Alert.alert(
      "Delete weighing?",
      `Remove ${formatWeight(record.weight)} recorded at ${record.time}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setSaving(true);
              onBusyChange?.(true);

              await deleteWeighing(db, record.id);

              resetForm();

              await onSaved();
            } catch (error) {
              console.error(error);

              Alert.alert("Unable to delete weighing", "Please try again.");
            } finally {
              setSaving(false);
              onBusyChange?.(false);
            }
          },
        },
      ],
    );
  }

  return (
    <SectionCard title="Weighing" icon={Scale}>
      <View style={styles.container}>
        {/* Weighing form */}

        {showForm && (
          <View style={styles.form}>
            <TimeInput
              label="Time of weighing"
              value={time}
              onChange={setTime}
              disabled={saving}
            />

            <FormInput
              label="Weight (g)"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="Enter weight in grams"
              editable={!saving}
            />
          </View>
        )}

        {/* Weight comparisons */}

        <View
          style={[
            styles.comparisonCard,
            {
              backgroundColor: colors.surfaceSecondary,
            },
          ]}
        >
          <View style={styles.comparison}>
            <Text
              style={[styles.comparisonLabel, { color: colors.textSecondary }]}
            >
              Yesterday
            </Text>

            <Text style={[styles.comparisonWeight, { color: colors.text }]}>
              {formatWeight(yesterdayWeight)}
            </Text>

            <Text style={[styles.difference, { color: colors.accent }]}>
              {formatWeightDifference(yesterdayDifference)}
            </Text>
          </View>

          <View
            style={[
              styles.divider,
              {
                backgroundColor: colors.border,
              },
            ]}
          />

          <View style={styles.comparison}>
            <Text
              style={[styles.comparisonLabel, { color: colors.textSecondary }]}
            >
              Flying weight
            </Text>

            <Text style={[styles.comparisonWeight, { color: colors.text }]}>
              {formatWeight(flyingWeight)}
            </Text>

            <Text style={[styles.difference, { color: colors.accent }]}>
              {formatWeightDifference(flyingDifference)}
            </Text>
          </View>
        </View>

        {/* Notes and save */}

        {showForm && (
          <View style={styles.form}>
            <FormInput
              label="Weighing notes (optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Before feeding, after flying..."
              editable={!saving}
            />

            <Button
              title={editingId !== null ? "Save changes" : "Save weighing"}
              icon={Save}
              onPress={handleSave}
              loading={saving}
              disabled={!validWeight}
            />

            {(weighings.length > 0 || editingId !== null) && (
              <Button
                title="Cancel"
                variant="secondary"
                onPress={resetForm}
                disabled={saving}
              />
            )}
          </View>
        )}

        {/* Saved weighings */}

        {!showForm && (
          <View style={styles.records}>
            {weighings.map((record) => (
              <View
                key={record.id}
                style={[
                  styles.record,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.recordContent}>
                  <Text
                    style={[styles.recordWeight, { color: colors.primary }]}
                  >
                    {formatWeight(record.weight)}
                  </Text>

                  <View style={styles.timeRow}>
                    <Clock size={14} color={colors.textSecondary} />

                    <Text
                      style={[
                        styles.recordTime,
                        {
                          color: colors.textSecondary,
                        },
                      ]}
                    >
                      {record.time}
                    </Text>
                  </View>

                  {record.notes && (
                    <Text
                      style={[
                        styles.recordNotes,
                        {
                          color: colors.textSecondary,
                        },
                      ]}
                    >
                      {record.notes}
                    </Text>
                  )}
                </View>

                <View style={styles.actions}>
                  <Pressable
                    accessibilityLabel="Edit weighing"
                    disabled={saving}
                    onPress={() => handleEdit(record)}
                    style={[
                      styles.actionButton,
                      {
                        backgroundColor: colors.primaryLight,
                      },
                    ]}
                  >
                    <Pencil size={17} color={colors.primary} />
                  </Pressable>

                  <Pressable
                    accessibilityLabel="Delete weighing"
                    disabled={saving}
                    onPress={() => handleDelete(record)}
                    style={[
                      styles.actionButton,
                      {
                        backgroundColor: colors.dangerLight,
                      },
                    ]}
                  >
                    <Trash2 size={17} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))}

            <Button
              title={
                weighings.length > 0 ? "Add another weighing" : "Add weighing"
              }
              icon={Plus}
              variant="secondary"
              onPress={handleNewWeighing}
              disabled={saving}
            />
          </View>
        )}
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },

  form: {
    gap: spacing.md,
  },

  comparisonCard: {
    flexDirection: "row",
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
  },

  comparison: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xxs,
  },

  comparisonLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    textAlign: "center",
  },

  comparisonWeight: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.lg,
  },

  difference: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  divider: {
    width: 1,
    marginVertical: spacing.xxs,
  },

  records: {
    gap: spacing.sm,
  },

  record: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },

  recordContent: {
    flex: 1,
    gap: spacing.xxs,
  },

  recordWeight: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
  },

  recordTime: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  recordNotes: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 19,
    marginTop: spacing.xxs,
  },

  actions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  actionButton: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
});
