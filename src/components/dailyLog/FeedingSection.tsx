import { useState } from "react";

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Keyboard,
} from "react-native";

import { useSQLiteContext } from "expo-sqlite";

import {
  Drumstick,
  Save,
  Plus,
  Pencil,
  Trash2,
  Clock,
  Target,
} from "lucide-react-native";

import type { FoodType, FoodUnit } from "../../types";

import {
  saveProvidedFeeding,
  updateFeeding,
  deleteFeeding,
  type FeedingWithDetails,
} from "../../services/feedingService";

import { formatFoodAmount, getFoodIllustration } from "../../utils/formatFood";

import { getCurrentTime } from "../../utils/dateTime";

import { useTheme } from "../../hooks/useTheme";
import { useFeeding } from "../../hooks/useFeeding";

import SectionCard from "../ui/SectionCard";
import Button from "../ui/Button";
import FormInput from "../ui/FormInput";
import TimeInput from "../ui/TimeInput";

import FoodIllustration from "../FoodIllustration";

import FoodSelector from "./FoodSelector";
import FoodUnitSelector from "./FoodUnitSelector";
import FeedingSummaryCard from "./FeedingSummaryCard";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  birdId: number;
  date: string;
  onBusyChange?: (busy: boolean) => void;
};

function parseAmount(value: string): number {
  const normalized = value.trim().replace(",", ".");

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return NaN;
  }

  return Number(normalized);
}

export default function FeedingSection({ birdId, date, onBusyChange }: Props) {
  const db = useSQLiteContext();
  const { colors } = useTheme();

  const {
    foodTypes,
    feedings,
    providedFeedings,
    caughtFeedings,
    summary,
    loading,
    error,
    refresh,
  } = useFeeding(birdId, date);

  const [selectedFoodId, setSelectedFoodId] = useState<number | null>(null);

  const [amount, setAmount] = useState("");

  const [unit, setUnit] = useState<FoodUnit>("grams");

  const [measuredWeight, setMeasuredWeight] = useState("");

  const [time, setTime] = useState(getCurrentTime);

  const [notes, setNotes] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);

  const [formOpen, setFormOpen] = useState(false);

  const showForm = formOpen || providedFeedings.length === 0;

  const parsedAmount = parseAmount(amount);

  const validAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const validMeasuredWeight =
    !measuredWeight.trim() ||
    (Number.isFinite(parseAmount(measuredWeight)) &&
      parseAmount(measuredWeight) > 0);

  function resetForm() {
    setSelectedFoodId(null);
    setAmount("");
    setUnit("grams");
    setMeasuredWeight("");
    setTime(getCurrentTime());
    setNotes("");
    setEditingId(null);
    setFormOpen(false);
  }

  function handleSelectFood(food: FoodType) {
    if (selectedFoodId !== food.id) {
      setAmount("");
      setMeasuredWeight("");
    }

    setSelectedFoodId(food.id);
    setUnit(food.defaultUnit);
  }

  function handleUnitChange(newUnit: FoodUnit) {
    if (newUnit !== unit) {
      setAmount("");
      setMeasuredWeight("");
    }

    setUnit(newUnit);
  }

  function handleEdit(record: FeedingWithDetails) {
    setEditingId(record.id);

    setSelectedFoodId(record.foodTypeId);

    setAmount(String(record.amount));
    setUnit(record.unit);

    setMeasuredWeight(
      record.unit === "pieces" && record.weightInGrams !== null
        ? String(record.weightInGrams)
        : "",
    );

    setTime(record.time ?? getCurrentTime());
    setNotes(record.notes ?? "");

    setFormOpen(true);
  }

  async function handleSave() {
    if (saving) {
      return;
    }

    if (selectedFoodId === null) {
      Alert.alert("Select food", "Please select a food type.");

      return;
    }

    if (!validAmount) {
      Alert.alert("Invalid amount", "Please enter a valid quantity.");

      return;
    }

    if (unit === "pieces" && !validMeasuredWeight) {
      Alert.alert("Invalid weight", "Please enter a valid measured weight.");

      return;
    }

    Keyboard.dismiss();

    const weightInGrams =
      unit === "grams"
        ? parsedAmount
        : measuredWeight.trim()
          ? parseAmount(measuredWeight)
          : null;

    try {
      setSaving(true);
      onBusyChange?.(true);

      if (editingId !== null) {
        await updateFeeding(db, editingId, {
          foodTypeId: selectedFoodId,
          amount: parsedAmount,
          unit,
          weightInGrams,
          time,
          notes: notes.trim() || null,
        });
      } else {
        await saveProvidedFeeding(
          db,
          birdId,
          date,
          selectedFoodId,
          parsedAmount,
          unit,
          time,
          weightInGrams,
          notes.trim() || null,
        );
      }

      resetForm();

      await refresh();
    } catch (error) {
      console.error("Unable to save feeding:", error);

      Alert.alert(
        "Unable to save feeding",
        "Please check your information and try again.",
      );
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  function handleDelete(record: FeedingWithDetails) {
    Alert.alert(
      "Delete feeding?",
      `Remove ${record.foodName ?? "this feeding"} from the daily log?`,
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

              await deleteFeeding(db, record.id);

              resetForm();

              await refresh();
            } catch (error) {
              console.error(error);

              Alert.alert("Unable to delete feeding", "Please try again.");
            } finally {
              setSaving(false);
              onBusyChange?.(false);
            }
          },
        },
      ],
    );
  }

  if (loading) {
    return (
      <SectionCard title="Feeding" icon={Drumstick}>
        <ActivityIndicator color={colors.primary} />
      </SectionCard>
    );
  }

  if (error) {
    return (
      <SectionCard title="Feeding" icon={Drumstick}>
        <View style={styles.container}>
          <Text style={{ color: colors.danger }}>{error}</Text>

          <Button title="Try again" onPress={refresh} />
        </View>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Feeding" icon={Drumstick}>
      <View style={styles.container}>
        {/* Provided food form */}

        {showForm && (
          <View style={styles.form}>
            <TimeInput
              label="Feeding time"
              value={time}
              onChange={setTime}
              disabled={saving}
            />

            <FoodSelector
              foodTypes={foodTypes}
              selectedFoodId={selectedFoodId}
              onSelect={handleSelectFood}
              disabled={saving}
            />

            {selectedFoodId !== null && (
              <>
                <FoodUnitSelector
                  value={unit}
                  onChange={handleUnitChange}
                  disabled={saving}
                />

                <FormInput
                  label={unit === "grams" ? "Amount (g)" : "Number of pieces"}
                  placeholder={
                    unit === "grams"
                      ? "Enter amount in grams"
                      : "Enter quantity"
                  }
                  value={amount}
                  onChangeText={setAmount}
                  keyboardType="decimal-pad"
                  editable={!saving}
                />

                {unit === "pieces" && (
                  <FormInput
                    label="Total measured weight (g) — optional"
                    placeholder="Combined weight of all pieces"
                    value={measuredWeight}
                    onChangeText={setMeasuredWeight}
                    keyboardType="decimal-pad"
                    editable={!saving}
                  />
                )}

                <FormInput
                  label="Feeding notes (optional)"
                  placeholder="Additional observations..."
                  value={notes}
                  onChangeText={setNotes}
                  editable={!saving}
                />
              </>
            )}

            <Button
              title={editingId !== null ? "Save changes" : "Save feeding"}
              icon={Save}
              onPress={handleSave}
              loading={saving}
              disabled={
                selectedFoodId === null ||
                !validAmount ||
                (unit === "pieces" && !validMeasuredWeight)
              }
            />

            {providedFeedings.length > 0 && (
              <Button
                title="Cancel"
                variant="secondary"
                onPress={resetForm}
                disabled={saving}
              />
            )}
          </View>
        )}

        {/* Saved provided food */}

        {!showForm && (
          <View style={styles.records}>
            {providedFeedings.map((record) => {
              const illustration = getFoodIllustration(record.foodName ?? "");

              return (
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
                  <View style={styles.recordHeader}>
                    <View style={styles.illustration}>
                      {illustration ? (
                        <FoodIllustration food={illustration} size={54} />
                      ) : (
                        <Drumstick
                          size={28}
                          strokeWidth={1.5}
                          color={colors.primary}
                        />
                      )}
                    </View>

                    <View style={styles.details}>
                      <Text
                        style={[styles.foodName, { color: colors.primary }]}
                      >
                        {record.foodName}
                      </Text>

                      <Text style={[styles.amount, { color: colors.text }]}>
                        {formatFoodAmount(record.amount, record.unit)}
                      </Text>

                      {record.unit === "pieces" &&
                        record.weightInGrams !== null && (
                          <Text
                            style={[
                              styles.secondaryText,
                              {
                                color: colors.textSecondary,
                              },
                            ]}
                          >
                            {record.weightInGrams} g total
                          </Text>
                        )}

                      {record.time && (
                        <View style={styles.timeRow}>
                          <Clock size={13} color={colors.textSecondary} />

                          <Text
                            style={[
                              styles.secondaryText,
                              {
                                color: colors.textSecondary,
                              },
                            ]}
                          >
                            {record.time}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {record.notes && (
                    <Text
                      style={[styles.notes, { color: colors.textSecondary }]}
                    >
                      {record.notes}
                    </Text>
                  )}

                  <View style={styles.actions}>
                    <Pressable
                      accessibilityLabel="Edit feeding"
                      disabled={saving}
                      onPress={() => handleEdit(record)}
                      style={[
                        styles.actionButton,
                        {
                          backgroundColor: colors.primaryLight,
                        },
                      ]}
                    >
                      <Pencil size={16} color={colors.primary} />

                      <Text
                        style={[styles.actionText, { color: colors.primary }]}
                      >
                        Edit
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityLabel="Delete feeding"
                      disabled={saving}
                      onPress={() => handleDelete(record)}
                      style={[
                        styles.actionButton,
                        {
                          backgroundColor: colors.dangerLight,
                        },
                      ]}
                    >
                      <Trash2 size={16} color={colors.danger} />

                      <Text
                        style={[styles.actionText, { color: colors.danger }]}
                      >
                        Delete
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}

            <Button
              title="Add another feeding"
              icon={Plus}
              variant="secondary"
              disabled={saving}
              onPress={() => {
                resetForm();
                setFormOpen(true);
              }}
            />
          </View>
        )}

        {/* Food consumed from catches */}

        {caughtFeedings.length > 0 && (
          <View style={styles.records}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Food from catches
            </Text>

            {caughtFeedings.map((record) => (
              <View
                key={record.id}
                style={[
                  styles.caughtRecord,
                  {
                    backgroundColor: colors.surfaceSecondary,
                  },
                ]}
              >
                <Target size={18} color={colors.primary} />

                <Text style={[styles.caughtName, { color: colors.text }]}>
                  {record.quarryName ?? "Catch"}
                </Text>

                <Text style={[styles.caughtAmount, { color: colors.primary }]}>
                  {formatFoodAmount(record.amount, record.unit)}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Daily consumption summary */}

        {feedings.length > 0 && !showForm && (
          <FeedingSummaryCard summary={summary} />
        )}
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },

  form: {
    gap: spacing.lg,
  },

  records: {
    gap: spacing.sm,
  },

  record: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
  },

  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  illustration: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },

  details: {
    flex: 1,
    gap: spacing.xxs,
  },

  foodName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },

  amount: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },

  secondaryText: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
  },

  notes: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },

  actions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  actionButton: {
    flex: 1,
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    gap: spacing.xs,
  },

  actionText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.lg,
  },

  caughtRecord: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },

  caughtName: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  caughtAmount: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },
});
