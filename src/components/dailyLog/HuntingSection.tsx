import { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Keyboard,
  ActivityIndicator,
} from "react-native";

import { useSQLiteContext } from "expo-sqlite";

import {
  Target,
  Plus,
  Pencil,
  Trash2,
  Save,
  Check,
  Users,
} from "lucide-react-native";

import type { Bird } from "../../types";

import type { CatchWithDetails } from "../../services/catchService";

import {
  saveCatchWithConsumption,
  deleteCatchWithConsumption,
  getCatchConsumption,
} from "../../services/catchManagementService";

import { useTheme } from "../../hooks/useTheme";

import { useHunting } from "../../hooks/useHunting";

import SectionCard from "../ui/SectionCard";
import Button from "../ui/Button";
import FormInput from "../ui/FormInput";
import StatusBadge from "../ui/StatusBadge";

import QuarrySelector, { QuarryIllustration } from "./QuarrySelector";

import { formatKillCount } from "../../utils/hunting";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  birdId: number;
  birds: Bird[];
  date: string;
  onSaved: () => void;
  onBusyChange?: (busy: boolean) => void;
};

export default function HuntingSection({
  birdId,
  birds,
  date,
  onSaved,
  onBusyChange,
}: Props) {
  const db = useSQLiteContext();
  const { colors } = useTheme();

  const {
    catches,
    quarrySpecies,
    totalKills,
    sharedKills,
    loading,
    error,
    refresh,
  } = useHunting(birdId, date);

  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);

  const [selectedSpecies, setSelectedSpecies] = useState<number | null>(null);

  const [quantity, setQuantity] = useState(1);

  const [participantIds, setParticipantIds] = useState<number[]>([birdId]);

  const [originalParticipants, setOriginalParticipants] = useState<number[]>(
    [],
  );

  const [consumption, setConsumption] = useState<Record<number, string>>({});

  const [notes, setNotes] = useState("");

  const [saving, setSaving] = useState(false);

  const currentBird = birds.find((bird) => bird.id === birdId);

  const otherBirds = birds.filter((bird) => bird.id !== birdId);

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setSelectedSpecies(null);
    setQuantity(1);
    setParticipantIds([birdId]);
    setOriginalParticipants([]);
    setConsumption({});
    setNotes("");
  }

  function handleAdd() {
    resetForm();
    setShowForm(true);
  }

  function toggleParticipant(id: number) {
    if (id === birdId) {
      return;
    }

    setParticipantIds((previous) =>
      previous.includes(id)
        ? previous.filter((participant) => participant !== id)
        : [...previous, id],
    );
  }

  function updateConsumption(id: number, value: string) {
    setConsumption((previous) => ({
      ...previous,
      [id]: value,
    }));
  }

  async function handleEdit(record: CatchWithDetails) {
    try {
      setSaving(true);
      onBusyChange?.(true);

      const participants = await getCatchConsumption(db, record.id);

      const amounts: Record<number, string> = {};

      for (const participant of participants) {
        amounts[participant.birdId] =
          participant.consumedGrams !== null
            ? String(participant.consumedGrams)
            : "";
      }

      const ids = participants.map((participant) => participant.birdId);

      setEditingId(record.id);
      setSelectedSpecies(record.quarrySpeciesId);
      setQuantity(record.quantity);

      setParticipantIds(ids);
      setOriginalParticipants(ids);

      setConsumption(amounts);
      setNotes(record.notes ?? "");
      setShowForm(true);
    } catch (error) {
      console.error(error);

      Alert.alert("Unable to open catch", "Please try again.");
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  async function saveRecord() {
    if (saving || selectedSpecies === null) {
      return;
    }

    Keyboard.dismiss();

    try {
      setSaving(true);
      onBusyChange?.(true);

      const participants = participantIds.map((id) => {
        const raw = (consumption[id] ?? "").trim().replace(",", ".");

        if (
          raw &&
          (!/^\d+(\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)))
        ) {
          throw new Error("Please enter a valid amount in grams.");
        }

        return {
          birdId: id,
          consumedGrams: raw === "" ? null : Number(raw),
        };
      });

      await saveCatchWithConsumption(db, {
        catchId: editingId ?? undefined,
        date,
        quarrySpeciesId: selectedSpecies,
        quantity,
        notes: notes.trim() || null,
        participants,
      });

      resetForm();

      await refresh();

      onSaved();
    } catch (error) {
      console.error(error);

      Alert.alert(
        "Unable to save catch",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  function handleSave() {
    if (selectedSpecies === null) {
      Alert.alert("Select a species", "Please select a quarry species.");

      return;
    }

    const removedParticipant = originalParticipants.some(
      (id) => !participantIds.includes(id),
    );

    if (
      editingId !== null &&
      (originalParticipants.length > 1 || participantIds.length > 1)
    ) {
      Alert.alert(
        "Update shared catch?",
        removedParticipant
          ? "Removing a bird also removes its linked food consumption from this catch."
          : "These changes will update the catch for all participating birds.",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Save changes",
            onPress: () => {
              void saveRecord();
            },
          },
        ],
      );

      return;
    }

    void saveRecord();
  }

  function handleDelete(record: CatchWithDetails) {
    const shared = record.participantCount > 1;

    Alert.alert(
      shared ? "Delete shared catch?" : "Delete catch?",
      shared
        ? "This will remove the catch and linked food consumption from all participating birds."
        : "This will remove the catch and its linked food consumption.",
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

              await deleteCatchWithConsumption(db, record.id);

              resetForm();

              await refresh();

              onSaved();
            } catch (error) {
              console.error(error);

              Alert.alert("Unable to delete catch", "Please try again.");
            } finally {
              setSaving(false);
              onBusyChange?.(false);
            }
          },
        },
      ],
    );
  }

  if (loading && !showForm) {
    return (
      <SectionCard title="Hunting" icon={Target}>
        <ActivityIndicator color={colors.primary} />
      </SectionCard>
    );
  }

  if (error) {
    return (
      <SectionCard title="Hunting" icon={Target}>
        <View style={styles.container}>
          <Text style={{ color: colors.danger }}>{error}</Text>

          <Button title="Try again" onPress={refresh} />
        </View>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Hunting"
      icon={Target}
      action={
        <StatusBadge
          label={formatKillCount(totalKills)}
          variant={totalKills > 0 ? "primary" : "neutral"}
        />
      }
    >
      <View style={styles.container}>
        {/* Existing catches */}

        {!showForm &&
          catches.map((record) => (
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
                <QuarryIllustration name={record.quarryName} size={60} />

                <View style={styles.details}>
                  <Text style={[styles.speciesName, { color: colors.primary }]}>
                    {record.quarryName}
                  </Text>

                  <Text style={[styles.quantity, { color: colors.text }]}>
                    Quantity: {record.quantity}
                  </Text>

                  {record.participantCount > 1 && (
                    <View style={styles.sharedRow}>
                      <Users size={14} color={colors.accent} />

                      <Text
                        style={[styles.sharedText, { color: colors.accent }]}
                      >
                        {record.participantNames}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {record.consumedGrams > 0 && (
                <Text style={[styles.body, { color: colors.textSecondary }]}>
                  Consumed by {currentBird?.name}:{" "}
                  {Number(record.consumedGrams.toFixed(1))} g
                </Text>
              )}

              {record.notes && (
                <Text style={[styles.body, { color: colors.textSecondary }]}>
                  {record.notes}
                </Text>
              )}

              <View style={styles.actions}>
                <Pressable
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

                  <Text style={[styles.actionText, { color: colors.primary }]}>
                    Edit
                  </Text>
                </Pressable>

                <Pressable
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

                  <Text style={[styles.actionText, { color: colors.danger }]}>
                    Delete
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}

        {/* Shared catch summary */}

        {!showForm && sharedKills > 0 && (
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            {sharedKills}{" "}
            {sharedKills === 1 ? "shared catch" : "shared catches"}
          </Text>
        )}

        {/* Add catch button */}

        {!showForm && (
          <Button
            title={catches.length > 0 ? "Add another catch" : "Add catch"}
            icon={Plus}
            variant="secondary"
            onPress={handleAdd}
            disabled={saving}
          />
        )}

        {/* Catch form */}

        {showForm && (
          <View style={styles.form}>
            <QuarrySelector
              species={quarrySpecies}
              selectedId={selectedSpecies}
              onSelect={setSelectedSpecies}
              quantity={quantity}
              onQuantityChange={setQuantity}
              onSpeciesAdded={refresh}
              disabled={saving}
            />

            {/* Shared catch selection */}

            {otherBirds.map((bird) => {
              const selected = participantIds.includes(bird.id);

              return (
                <Pressable
                  key={bird.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{
                    checked: selected,
                  }}
                  disabled={saving}
                  onPress={() => toggleParticipant(bird.id)}
                  style={[
                    styles.sharedButton,
                    {
                      backgroundColor: selected
                        ? colors.primaryLight
                        : colors.background,

                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Users size={21} strokeWidth={1.7} color={colors.primary} />

                  <Text style={[styles.sharedLabel, { color: colors.text }]}>
                    Shared with {bird.name}
                  </Text>

                  <View
                    style={[
                      styles.checkbox,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : "transparent",

                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    {selected && (
                      <Check size={15} color={colors.primaryForeground} />
                    )}
                  </View>
                </Pressable>
              );
            })}

            {/* Consumption */}

            <View style={styles.consumption}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Food consumed
              </Text>

              <Text style={[styles.body, { color: colors.textSecondary }]}>
                Enter the total amount consumed from this catch. Leave blank if
                nothing was recorded.
              </Text>

              {participantIds.map((id) => {
                const participant = birds.find((bird) => bird.id === id);

                return (
                  <FormInput
                    key={id}
                    label={`${participant?.name ?? "Bird"} (g)`}
                    placeholder="Optional"
                    keyboardType="decimal-pad"
                    value={consumption[id] ?? ""}
                    onChangeText={(value) => updateConsumption(id, value)}
                    editable={!saving}
                  />
                );
              })}
            </View>

            {/* Notes */}

            <FormInput
              label="Notes (optional)"
              placeholder="Additional observations..."
              value={notes}
              onChangeText={setNotes}
              multiline
              editable={!saving}
            />

            {/* Actions */}

            <Button
              title={editingId !== null ? "Save changes" : "Save catch"}
              icon={Save}
              onPress={handleSave}
              loading={saving}
              disabled={selectedSpecies === null}
            />

            <Button
              title="Cancel"
              variant="secondary"
              onPress={resetForm}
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
    gap: spacing.lg,
  },

  record: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },

  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  details: {
    flex: 1,
    gap: spacing.xxs,
  },

  speciesName: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },

  quantity: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  sharedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
    marginTop: spacing.xxs,
  },

  sharedText: {
    flexShrink: 1,
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
  },

  body: {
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
    gap: spacing.xs,
    borderRadius: radius.sm,
  },

  actionText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  sharedButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },

  sharedLabel: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSizes.md,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },

  consumption: {
    gap: spacing.sm,
  },

  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.lg,
  },
});
