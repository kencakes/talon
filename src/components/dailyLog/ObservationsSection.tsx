import { useCallback, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  Keyboard,
  ActivityIndicator,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import { NotebookPen, Plus, Pencil, Trash2, Save } from "lucide-react-native";

import type { Behaviour, Responsiveness } from "../../types";

import {
  behaviourOptions,
  responsivenessOptions,
  getBehaviourLabel,
  getResponsivenessLabel,
} from "../../constants/observationOptions";

import { getDailyLogByDate } from "../../services/dailyLogService";

import {
  saveObservations,
  clearObservations,
  type ObservationInput,
} from "../../services/observationService";

import { useTheme } from "../../hooks/useTheme";

import SectionCard from "../ui/SectionCard";
import ChoiceSelector from "../ui/ChoiceSelector";
import FormInput from "../ui/FormInput";
import Button from "../ui/Button";
import InfoRow from "../ui/InfoRow";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  birdId: number;
  date: string;
  onBusyChange?: (busy: boolean) => void;
};

const emptyObservation: ObservationInput = {
  behaviour: null,
  responsiveness: null,
  comments: null,
};

export default function ObservationsSection({
  birdId,
  date,
  onBusyChange,
}: Props) {
  const db = useSQLiteContext();

  const { colors } = useTheme();

  const [saved, setSaved] = useState<ObservationInput>(emptyObservation);

  const [behaviour, setBehaviour] = useState<Behaviour | null>(null);

  const [responsiveness, setResponsiveness] = useState<Responsiveness | null>(
    null,
  );

  const [comments, setComments] = useState("");

  const [editing, setEditing] = useState(false);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const hasObservations = Boolean(
    saved.behaviour || saved.responsiveness || saved.comments,
  );

  const hasChanges =
    behaviour !== saved.behaviour ||
    responsiveness !== saved.responsiveness ||
    comments.trim() !== (saved.comments ?? "");

  // Retrieve saved observations

  const loadObservations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const dailyLog = await getDailyLogByDate(db, birdId, date);

      const data: ObservationInput = {
        behaviour: dailyLog?.behaviour ?? null,

        responsiveness: dailyLog?.responsiveness ?? null,

        comments: dailyLog?.comments ?? null,
      };

      setSaved(data);
    } catch (error) {
      console.error("Failed to load observations:", error);

      setError("Unable to load observations.");
    } finally {
      setLoading(false);
    }
  }, [db, birdId, date]);

  useFocusEffect(
    useCallback(() => {
      void loadObservations();
    }, [loadObservations]),
  );

  // Open the form

  function handleEdit() {
    setBehaviour(saved.behaviour);

    setResponsiveness(saved.responsiveness);

    setComments(saved.comments ?? "");

    setEditing(true);
  }

  // Close the form

  function handleCancel() {
    Keyboard.dismiss();

    if (hasChanges) {
      Alert.alert(
        "Discard changes?",
        "Your unsaved observations will be lost.",
        [
          {
            text: "Keep editing",
            style: "cancel",
          },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => setEditing(false),
          },
        ],
      );

      return;
    }

    setEditing(false);
  }

  // Save observations

  async function handleSave() {
    if (saving) {
      return;
    }

    Keyboard.dismiss();

    const data: ObservationInput = {
      behaviour,
      responsiveness,
      comments: comments.trim() || null,
    };

    try {
      setSaving(true);
      onBusyChange?.(true);

      await saveObservations(db, birdId, date, data);

      setSaved(data);
      setEditing(false);
    } catch (error) {
      console.error("Unable to save observations:", error);

      Alert.alert("Unable to save", "Please try again.");
    } finally {
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  // Delete observations

  function handleDelete() {
    Alert.alert(
      "Delete observations?",
      "This will remove the behaviour, responsiveness and comments for this day. Other daily records will remain unchanged.",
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

              await clearObservations(db, birdId, date);

              setSaved(emptyObservation);
              setBehaviour(null);
              setResponsiveness(null);
              setComments("");
              setEditing(false);
            } catch (error) {
              console.error(error);

              Alert.alert("Unable to delete", "Please try again.");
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
      <SectionCard title="Observations" icon={NotebookPen}>
        <ActivityIndicator color={colors.primary} />
      </SectionCard>
    );
  }

  if (error) {
    return (
      <SectionCard title="Observations" icon={NotebookPen}>
        <View style={styles.container}>
          <Text style={[styles.body, { color: colors.danger }]}>{error}</Text>

          <Button title="Try again" onPress={loadObservations} />
        </View>
      </SectionCard>
    );
  }

  return (
    <SectionCard title="Observations" icon={NotebookPen}>
      <View style={styles.container}>
        {/* Empty state */}

        {!editing && !hasObservations && (
          <Button
            title="Add observations"
            icon={Plus}
            variant="secondary"
            onPress={handleEdit}
            disabled={saving}
          />
        )}

        {/* Saved observations */}

        {!editing && hasObservations && (
          <View style={styles.container}>
            {saved.behaviour && (
              <InfoRow
                label="Behaviour"
                value={getBehaviourLabel(saved.behaviour)}
                last={!saved.responsiveness}
              />
            )}

            {saved.responsiveness && (
              <InfoRow
                label="Responsiveness"
                value={getResponsivenessLabel(saved.responsiveness)}
                last
              />
            )}

            {saved.comments && (
              <View
                style={[
                  styles.commentsCard,
                  {
                    backgroundColor: colors.background,

                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.commentsLabel, { color: colors.primary }]}>
                  Comments
                </Text>

                <Text
                  selectable
                  style={[styles.comments, { color: colors.text }]}
                >
                  {saved.comments}
                </Text>
              </View>
            )}

            {/* Actions */}

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit observations"
                disabled={saving}
                onPress={handleEdit}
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
                accessibilityRole="button"
                accessibilityLabel="Delete observations"
                disabled={saving}
                onPress={handleDelete}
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
        )}

        {/* Observation form */}

        {editing && (
          <View style={styles.form}>
            <ChoiceSelector<Behaviour>
              label="Behaviour"
              options={behaviourOptions}
              value={behaviour}
              onChange={setBehaviour}
              disabled={saving}
            />

            <ChoiceSelector<Responsiveness>
              label="Responsiveness"
              options={responsivenessOptions}
              value={responsiveness}
              onChange={setResponsiveness}
              disabled={saving}
            />

            <FormInput
              label="General comments"
              value={comments}
              onChangeText={setComments}
              placeholder="Anything worth remembering about today..."
              multiline
              editable={!saving}
              style={styles.commentsInput}
            />

            <Button
              title={hasObservations ? "Save changes" : "Save observations"}
              icon={Save}
              onPress={handleSave}
              loading={saving}
              disabled={!hasChanges}
            />

            <Button
              title="Cancel"
              variant="secondary"
              onPress={handleCancel}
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
    gap: spacing.xl,
  },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 22,
  },

  commentsInput: {
    minHeight: 150,
  },

  commentsCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.xs,
  },

  commentsLabel: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.sm,
  },

  comments: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 23,
  },

  actions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  actionButton: {
    flex: 1,
    minHeight: 42,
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
});
