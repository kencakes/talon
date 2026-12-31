import { useEffect, useState } from "react";

import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Alert,
  Platform,
  ActivityIndicator,
} from "react-native";

import { usePreventRemove } from "@react-navigation/native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
  Camera,
  CalendarDays,
  Check,
  Feather,
  Fingerprint,
  NotebookPen,
  Save,
  Trash2,
  X,
} from "lucide-react-native";

import { useSQLiteContext } from "expo-sqlite";

import { format, parseISO } from "date-fns";

import type { RootStackParamList } from "../navigation/types";

import type { BirdSex } from "../types";

import Screen from "../components/ui/Screen";
import SectionCard from "../components/ui/SectionCard";
import FormInput from "../components/ui/FormInput";
import Button from "../components/ui/Button";

import { useTheme } from "../hooks/useTheme";

import { useBirdProfile } from "../hooks/useBirdProfile";

import { updateBird } from "../services/birdService";

import {
  pickBirdPhoto,
  saveBirdPhoto,
  deleteBirdPhoto,
} from "../services/photoService";

import { formatBirdAge } from "../utils/formatBirdAge";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = NativeStackScreenProps<RootStackParamList, "EditBirdProfile">;

const sexOptions: {
  label: string;
  value: BirdSex;
}[] = [
  { label: "Male", value: "male" },
  { label: "Female", value: "female" },
  { label: "Unknown", value: "unknown" },
];

export default function EditBirdProfileScreen({ route, navigation }: Props) {
  const { birdId } = route.params;

  const db = useSQLiteContext();
  const { colors, isDark } = useTheme();

  const { bird, loading, error } = useBirdProfile(birdId);

  const [name, setName] = useState("");

  const [sex, setSex] = useState<BirdSex>("unknown");

  const [species, setSpecies] = useState("");

  const [scientificName, setScientificName] = useState("");

  const [hatchDate, setHatchDate] = useState<string | null>(null);

  const [ringNumber, setRingNumber] = useState("");

  const [microchipNumber, setMicrochipNumber] = useState("");

  const [notes, setNotes] = useState("");

  const [photoUri, setPhotoUri] = useState<string | null>(null);

  const [showDatePicker, setShowDatePicker] = useState(false);

  const [saving, setSaving] = useState(false);

  const [initialized, setInitialized] = useState(false);

  const [saved, setSaved] = useState(false);

  // Populate the form once

  useEffect(() => {
    if (!bird || initialized) {
      return;
    }

    setName(bird.name);
    setSpecies(bird.species);
    setScientificName(bird.scientificName);
    setSex(bird.sex);
    setHatchDate(bird.hatchDate);
    setRingNumber(bird.ringNumber ?? "");
    setMicrochipNumber(bird.microchipNumber ?? "");
    setNotes(bird.notes ?? "");
    setPhotoUri(bird.photoUri);

    setInitialized(true);
  }, [bird, initialized]);

  // Detect unsaved changes

  const hasChanges = Boolean(
    bird &&
    initialized &&
    (name !== bird.name ||
      species !== bird.species ||
      scientificName !== bird.scientificName ||
      sex !== bird.sex ||
      hatchDate !== bird.hatchDate ||
      ringNumber !== (bird.ringNumber ?? "") ||
      microchipNumber !== (bird.microchipNumber ?? "") ||
      notes !== (bird.notes ?? "") ||
      photoUri !== bird.photoUri),
  );

  // Protect unsaved changes

  usePreventRemove(!saved && (hasChanges || saving), ({ data }) => {
    if (saving) {
      return;
    }

    Alert.alert(
      "Discard changes?",
      "You have unsaved changes to this profile.",
      [
        {
          text: "Keep editing",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => navigation.dispatch(data.action),
        },
      ],
    );
  });

  useEffect(() => {
    if (saved) {
      navigation.goBack();
    }
  }, [saved, navigation]);

  // Select photograph

  async function handleSelectPhoto() {
    try {
      const uri = await pickBirdPhoto();

      if (uri) {
        setPhotoUri(uri);
      }
    } catch (error) {
      console.error(error);

      Alert.alert(
        "Unable to select photograph",
        "Please try selecting another image.",
      );
    }
  }

  // Remove photograph

  function handleRemovePhoto() {
    Alert.alert(
      "Remove photograph?",
      "The original photograph will remain in your gallery.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => setPhotoUri(null),
        },
      ],
    );
  }

  // Save bird profile

  async function handleSave() {
    if (!bird || saving) {
      return;
    }

    if (!name.trim()) {
      Alert.alert("Missing name", "Please enter a name.");
      return;
    }

    if (!species.trim()) {
      Alert.alert("Missing species", "Please enter a species.");
      return;
    }

    setSaving(true);

    let newPhotoUri: string | null = null;

    try {
      let finalPhotoUri = photoUri;

      if (photoUri && photoUri !== bird.photoUri) {
        newPhotoUri = saveBirdPhoto(photoUri, birdId);

        finalPhotoUri = newPhotoUri;
      }

      await updateBird(db, birdId, {
        name: name.trim(),
        species: species.trim(),
        scientificName: scientificName.trim(),
        sex,
        hatchDate,
        ringNumber: ringNumber.trim() || null,
        microchipNumber: microchipNumber.trim() || null,
        notes: notes.trim() || null,
        photoUri: finalPhotoUri,
      });

      // Clean up the old photograph after saving

      if (bird.photoUri && bird.photoUri !== finalPhotoUri) {
        try {
          deleteBirdPhoto(bird.photoUri);
        } catch (error) {
          console.warn("Unable to remove old photograph:", error);
        }
      }

      setSaved(true);
    } catch (error) {
      console.error("Unable to save profile:", error);

      if (newPhotoUri) {
        try {
          deleteBirdPhoto(newPhotoUri);
        } catch (cleanupError) {
          console.warn(cleanupError);
        }
      }

      Alert.alert(
        "Unable to save",
        "Your changes could not be saved. Please try again.",
      );

      setSaving(false);
    }
  }

  if (loading || (bird && !initialized)) {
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

  if (error || !bird) {
    return (
      <Screen>
        <Text style={{ color: colors.danger }}>
          {error ?? "Bird not found."}
        </Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.container} pointerEvents={saving ? "none" : "auto"}>
        {/* Photograph */}

        <View style={styles.photoSection}>
          <Pressable
            onPress={handleSelectPhoto}
            accessibilityRole="button"
            accessibilityLabel="Select photograph"
            style={[
              styles.photoContainer,
              {
                backgroundColor: colors.primaryLight,
                borderColor: colors.border,
              },
            ]}
          >
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                style={styles.photo}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.placeholder}>
                <Feather size={56} strokeWidth={1.3} color={colors.primary} />

                <Text
                  style={[styles.placeholderText, { color: colors.primary }]}
                >
                  Add a photograph
                </Text>
              </View>
            )}

            <View
              style={[
                styles.cameraButton,
                {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <Camera size={21} color={colors.primaryForeground} />
            </View>
          </Pressable>

          {photoUri && (
            <Pressable onPress={handleRemovePhoto} style={styles.removePhoto}>
              <Trash2 size={16} color={colors.danger} />

              <Text style={[styles.removeText, { color: colors.danger }]}>
                Remove photograph
              </Text>
            </Pressable>
          )}
        </View>

        {/* General information */}

        <SectionCard title="General information" icon={Feather}>
          <View style={styles.fields}>
            <FormInput
              label="Name"
              value={name}
              onChangeText={setName}
              placeholder="Bird name"
              maxLength={60}
              autoCapitalize="words"
            />

            <FormInput
              label="Species"
              value={species}
              onChangeText={setSpecies}
              placeholder="Harris's hawk"
            />

            <FormInput
              label="Scientific name"
              value={scientificName}
              onChangeText={setScientificName}
              placeholder="Parabuteo unicinctus"
              autoCorrect={false}
            />

            {/* Sex */}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>Sex</Text>

              <View style={styles.sexOptions}>
                {sexOptions.map((option) => {
                  const selected = sex === option.value;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setSex(option.value)}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: selected,
                      }}
                      style={[
                        styles.sexOption,
                        {
                          backgroundColor: selected
                            ? colors.primaryLight
                            : colors.background,

                          borderColor: selected
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sexText,
                          {
                            color: selected
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Hatch date */}

            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>
                Hatch date
              </Text>

              <View style={styles.dateRow}>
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
                  <CalendarDays size={19} color={colors.primary} />

                  <Text
                    style={[
                      styles.dateText,
                      {
                        color: hatchDate ? colors.text : colors.textMuted,
                      },
                    ]}
                  >
                    {hatchDate
                      ? format(parseISO(hatchDate), "d MMMM yyyy")
                      : "Select hatch date"}
                  </Text>
                </Pressable>

                {hatchDate && (
                  <Pressable
                    accessibilityLabel="Clear hatch date"
                    onPress={() => {
                      setHatchDate(null);
                      setShowDatePicker(false);
                    }}
                    hitSlop={8}
                  >
                    <X size={20} color={colors.textSecondary} />
                  </Pressable>
                )}
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={hatchDate ? parseISO(hatchDate) : new Date()}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  maximumDate={new Date()}
                  themeVariant={isDark ? "dark" : "light"}
                  onChange={(event, date) => {
                    if (Platform.OS === "android") {
                      setShowDatePicker(false);
                    }

                    if (event.type === "set" && date) {
                      setHatchDate(format(date, "yyyy-MM-dd"));
                    }
                  }}
                />
              )}

              {showDatePicker && Platform.OS === "ios" && (
                <Button
                  title="Done"
                  icon={Check}
                  variant="secondary"
                  onPress={() => {
                    if (!hatchDate) {
                      setHatchDate(format(new Date(), "yyyy-MM-dd"));
                    }

                    setShowDatePicker(false);
                  }}
                />
              )}

              {hatchDate && (
                <Text style={[styles.age, { color: colors.textSecondary }]}>
                  Age: {formatBirdAge(hatchDate)}
                </Text>
              )}
            </View>
          </View>
        </SectionCard>

        {/* Identification */}

        <SectionCard title="Identification" icon={Fingerprint}>
          <View style={styles.fields}>
            <FormInput
              label="Ring number"
              value={ringNumber}
              onChangeText={setRingNumber}
              placeholder="Enter ring number"
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <FormInput
              label="Microchip number"
              value={microchipNumber}
              onChangeText={setMicrochipNumber}
              placeholder="Enter microchip number"
              keyboardType="number-pad"
              autoCorrect={false}
            />
          </View>
        </SectionCard>

        {/* Notes */}

        <SectionCard title="Personal notes" icon={NotebookPen}>
          <FormInput
            label="Notes"
            value={notes}
            onChangeText={setNotes}
            placeholder="Personality, habits, preferences..."
            multiline
          />
        </SectionCard>

        {/* Actions */}

        <View style={styles.actions}>
          <Button
            title="Save changes"
            icon={Save}
            onPress={handleSave}
            loading={saving}
            disabled={!hasChanges}
          />

          <Button
            title="Cancel"
            variant="secondary"
            onPress={() => navigation.goBack()}
            disabled={saving}
          />
        </View>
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

  photoSection: {
    gap: spacing.sm,
  },

  photoContainer: {
    width: "100%",
    aspectRatio: 1.5,
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: "hidden",
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
  },

  placeholderText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.md,
  },

  cameraButton: {
    position: "absolute",
    bottom: spacing.md,
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  removePhoto: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.xxs,
  },

  removeText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  fields: {
    gap: spacing.lg,
  },

  field: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  sexOptions: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  sexOption: {
    flex: 1,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: radius.md,
  },

  sexText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  dateButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 50,
    borderWidth: 1,
    borderRadius: radius.md,
  },

  dateText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
  },

  age: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    marginTop: spacing.xxs,
  },

  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
