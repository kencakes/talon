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

import { format, parseISO, addDays } from "date-fns";

import {
  Feather,
  Plus,
  Pill,
  History,
  CalendarDays,
  CalendarClock,
  Save,
  Pencil,
  Trash2,
  Check,
  X,
} from "lucide-react-native";

import type { RootStackParamList } from "../navigation/types";

import type { DewormingRecord } from "../types";

import Screen from "../components/ui/Screen";
import SectionCard from "../components/ui/SectionCard";
import FormInput from "../components/ui/FormInput";
import Button from "../components/ui/Button";
import InfoRow from "../components/ui/InfoRow";

import DewormingBadge from "../components/birds/DewormingBadge";

import { useTheme } from "../hooks/useTheme";

import { useDeworming } from "../hooks/useDeworming";

import {
  createDewormingRecord,
  updateDewormingRecord,
  deleteDewormingRecord,
} from "../services/dewormingService";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = NativeStackScreenProps<RootStackParamList, "Deworming">;

type DateField = "treatment" | "next";

function displayDate(date: string): string {
  return format(parseISO(date), "d MMMM yyyy");
}

export default function DewormingScreen({ route }: Props) {
  const { birdId, birdName } = route.params;

  const db = useSQLiteContext();
  const { colors, isDark } = useTheme();

  const {
    records,
    latestRecord,
    nextTreatmentDate,
    treatmentStatus,
    loading,
    error,
    refresh,
  } = useDeworming(birdId);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [productName, setProductName] = useState("");

  const [dosage, setDosage] = useState("");

  const [notes, setNotes] = useState("");

  const [date, setDate] = useState(new Date());

  const [nextDate, setNextDate] = useState<Date | null>(null);

  const [activeDateField, setActiveDateField] = useState<DateField | null>(
    null,
  );

  const [saving, setSaving] = useState(false);

  // Reset the treatment form

  function resetForm() {
    setProductName("");
    setDosage("");
    setNotes("");
    setDate(new Date());
    setNextDate(null);
    setEditingId(null);
    setActiveDateField(null);
    setShowForm(false);
  }

  // Open a new treatment form

  function handleAdd() {
    resetForm();
    setShowForm(true);
  }

  // Populate the form with an existing treatment

  function handleEdit(record: DewormingRecord) {
    setEditingId(record.id);

    setProductName(record.productName);
    setDosage(record.dosage ?? "");
    setNotes(record.notes ?? "");

    setDate(parseISO(record.date));

    setNextDate(
      record.nextTreatmentDate ? parseISO(record.nextTreatmentDate) : null,
    );

    setActiveDateField(null);
    setShowForm(true);
  }

  // Handle date selection

  function handleDateChange(field: DateField, selectedDate: Date) {
    if (field === "treatment") {
      setDate(selectedDate);

      if (
        nextDate &&
        format(nextDate, "yyyy-MM-dd") <= format(selectedDate, "yyyy-MM-dd")
      ) {
        setNextDate(null);
      }
    } else {
      setNextDate(selectedDate);
    }
  }

  // Save a new or edited treatment

  async function handleSave() {
    if (saving) {
      return;
    }

    if (!productName.trim()) {
      Alert.alert(
        "Missing product name",
        "Please enter the name of the product.",
      );

      return;
    }

    const treatmentDate = format(date, "yyyy-MM-dd");

    const scheduledDate = nextDate ? format(nextDate, "yyyy-MM-dd") : null;

    if (treatmentDate > format(new Date(), "yyyy-MM-dd")) {
      Alert.alert(
        "Invalid treatment date",
        "A completed treatment cannot be in the future.",
      );

      return;
    }

    if (scheduledDate && scheduledDate <= treatmentDate) {
      Alert.alert(
        "Invalid next treatment date",
        "Please select a date after the recorded treatment.",
      );

      return;
    }

    const data = {
      birdId,
      date: treatmentDate,
      productName: productName.trim(),
      dosage: dosage.trim() || null,
      notes: notes.trim() || null,
      nextTreatmentDate: scheduledDate,
    };

    try {
      setSaving(true);

      if (editingId !== null) {
        await updateDewormingRecord(db, editingId, data);
      } else {
        await createDewormingRecord(db, data);
      }

      resetForm();

      await refresh();
    } catch (error) {
      console.error("Unable to save treatment:", error);

      Alert.alert(
        "Unable to save",
        "Please check your information and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Delete a treatment

  function handleDelete(record: DewormingRecord) {
    Alert.alert(
      "Delete treatment?",
      `Remove ${record.productName} from ${displayDate(
        record.date,
      )}? This cannot be undone.`,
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

              await deleteDewormingRecord(db, record.id);

              if (editingId === record.id) {
                resetForm();
              }

              await refresh();
            } catch (error) {
              console.error(error);

              Alert.alert("Unable to delete", "Please try again.");
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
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
          <Text style={[styles.body, { color: colors.danger }]}>{error}</Text>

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

        {/* Last treatment */}

        <SectionCard title="Last treatment" icon={Pill}>
          {latestRecord ? (
            <View>
              <Text style={[styles.productName, { color: colors.primary }]}>
                {latestRecord.productName}
              </Text>

              <InfoRow label="Date" value={displayDate(latestRecord.date)} />

              <InfoRow label="Dosage" value={latestRecord.dosage} last />

              {latestRecord.notes && (
                <Text style={[styles.notes, { color: colors.textSecondary }]}>
                  {latestRecord.notes}
                </Text>
              )}
            </View>
          ) : (
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              No treatments recorded yet.
            </Text>
          )}
        </SectionCard>

        {/* Next treatment */}

        <SectionCard title="Next treatment" icon={CalendarClock}>
          <View style={styles.nextTreatment}>
            {nextTreatmentDate && (
              <Text style={[styles.nextDate, { color: colors.primary }]}>
                {displayDate(nextTreatmentDate)}
              </Text>
            )}

            <DewormingBadge treatmentStatus={treatmentStatus} />
          </View>
        </SectionCard>

        {/* Add treatment button */}

        {!showForm && (
          <Button
            title="Add treatment"
            icon={Plus}
            onPress={handleAdd}
            disabled={saving}
          />
        )}

        {/* Treatment form */}

        {showForm && (
          <SectionCard
            title={editingId !== null ? "Edit treatment" : "New treatment"}
            icon={Pill}
          >
            <View style={styles.form}>
              {/* Treatment date */}

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Treatment date
                </Text>

                <Pressable
                  onPress={() => setActiveDateField("treatment")}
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
              </View>

              <FormInput
                label="Product name"
                value={productName}
                onChangeText={setProductName}
                placeholder="Enter product name"
                autoCorrect={false}
              />

              <FormInput
                label="Dosage (optional)"
                value={dosage}
                onChangeText={setDosage}
                placeholder="Enter recorded dosage and unit"
                autoCorrect={false}
              />

              {/* Next treatment date */}

              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.text }]}>
                  Next treatment (optional)
                </Text>

                <View style={styles.dateRow}>
                  <Pressable
                    onPress={() => setActiveDateField("next")}
                    style={[
                      styles.dateButton,
                      styles.flex,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <CalendarClock size={20} color={colors.primary} />

                    <Text
                      style={[
                        styles.dateText,
                        {
                          color: nextDate ? colors.text : colors.textMuted,
                        },
                      ]}
                    >
                      {nextDate
                        ? format(nextDate, "d MMMM yyyy")
                        : "Select a date"}
                    </Text>
                  </Pressable>

                  {nextDate && (
                    <Pressable
                      accessibilityLabel="Clear next treatment date"
                      hitSlop={10}
                      onPress={() => {
                        setNextDate(null);
                        setActiveDateField(null);
                      }}
                    >
                      <X size={20} color={colors.textSecondary} />
                    </Pressable>
                  )}
                </View>
              </View>

              {/* Native date picker */}

              {activeDateField && (
                <View style={styles.field}>
                  <DateTimePicker
                    key={activeDateField}
                    value={
                      activeDateField === "treatment"
                        ? date
                        : (nextDate ?? addDays(date, 1))
                    }
                    mode="date"
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    maximumDate={
                      activeDateField === "treatment" ? new Date() : undefined
                    }
                    minimumDate={
                      activeDateField === "next" ? addDays(date, 1) : undefined
                    }
                    themeVariant={isDark ? "dark" : "light"}
                    onChange={(event, selected) => {
                      if (event.type === "set" && selected) {
                        handleDateChange(activeDateField, selected);
                      }

                      if (Platform.OS === "android") {
                        setActiveDateField(null);
                      }
                    }}
                  />

                  {Platform.OS === "ios" && (
                    <Button
                      title="Done"
                      icon={Check}
                      variant="secondary"
                      onPress={() => {
                        if (activeDateField === "next" && !nextDate) {
                          setNextDate(addDays(date, 1));
                        }

                        setActiveDateField(null);
                      }}
                    />
                  )}
                </View>
              )}

              <FormInput
                label="Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Additional observations..."
                multiline
              />

              <Button
                title={editingId !== null ? "Save changes" : "Save treatment"}
                icon={Save}
                onPress={handleSave}
                loading={saving}
                disabled={!productName.trim()}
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

        {/* Treatment history */}

        {!showForm && (
          <SectionCard title="Treatment history" icon={History}>
            {records.length === 0 ? (
              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Your treatment history will appear here.
              </Text>
            ) : (
              records.map((record, index) => (
                <View
                  key={record.id}
                  style={[
                    styles.historyRecord,
                    {
                      borderBottomColor: colors.divider,
                      borderBottomWidth: index === records.length - 1 ? 0 : 1,
                    },
                  ]}
                >
                  <View style={styles.historyHeader}>
                    <View style={styles.flex}>
                      <Text
                        style={[
                          styles.historyProduct,
                          { color: colors.primary },
                        ]}
                      >
                        {record.productName}
                      </Text>

                      <Text
                        style={[
                          styles.historyDate,
                          {
                            color: colors.textSecondary,
                          },
                        ]}
                      >
                        {displayDate(record.date)}
                      </Text>
                    </View>

                    <View style={styles.actions}>
                      <Pressable
                        accessibilityLabel="Edit treatment"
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
                        accessibilityLabel="Delete treatment"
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

                  {record.dosage && (
                    <Text
                      style={[styles.historyDetails, { color: colors.text }]}
                    >
                      Dosage: {record.dosage}
                    </Text>
                  )}

                  {record.nextTreatmentDate && (
                    <Text
                      style={[
                        styles.historyDetails,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Next scheduled treatment:{" "}
                      {displayDate(record.nextTreatmentDate)}
                    </Text>
                  )}

                  {record.notes && (
                    <Text
                      style={[styles.notes, { color: colors.textSecondary }]}
                    >
                      {record.notes}
                    </Text>
                  )}
                </View>
              ))
            )}
          </SectionCard>
        )}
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

  flex: {
    flex: 1,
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

  productName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
    marginBottom: spacing.xs,
  },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 22,
  },

  notes: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 21,
    marginTop: spacing.xs,
  },

  nextTreatment: {
    gap: spacing.sm,
  },

  nextDate: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  form: {
    gap: spacing.lg,
  },

  field: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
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

  dateText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
  },

  historyRecord: {
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },

  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  historyProduct: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.lg,
  },

  historyDate: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    marginTop: spacing.xxs,
  },

  historyDetails: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },

  actions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  actionButton: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
});
