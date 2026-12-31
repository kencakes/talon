import {
  View,
  Text,
  Image,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import {
  Feather,
  Fingerprint,
  Scale,
  NotebookPen,
  ChevronRight,
  Pill,
} from "lucide-react-native";

import { format, parseISO, isValid } from "date-fns";

import type { RootStackParamList } from "../navigation/types";

import Screen from "../components/ui/Screen";
import SectionCard from "../components/ui/SectionCard";
import InfoRow from "../components/ui/InfoRow";

import DewormingBadge from "../components/birds/DewormingBadge";

import { useTheme } from "../hooks/useTheme";

import { useBirdProfile } from "../hooks/useBirdProfile";

import { useDeworming } from "../hooks/useDeworming";

import { formatBirdAge } from "../utils/formatBirdAge";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = NativeStackScreenProps<RootStackParamList, "BirdProfile">;

function formatDate(date: string | null): string | null {
  if (!date) {
    return null;
  }

  const parsedDate = parseISO(date);

  return isValid(parsedDate) ? format(parsedDate, "d MMMM yyyy") : null;
}

export default function BirdProfileScreen({ route, navigation }: Props) {
  const { birdId } = route.params;

  const { colors } = useTheme();

  const { bird, flyingWeight, loading, error, refresh } =
    useBirdProfile(birdId);

  const {
    latestRecord,
    nextTreatmentDate,
    treatmentStatus,
    loading: dewormingLoading,
    error: dewormingError,
  } = useDeworming(birdId);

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

  if (error || !bird) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <Text style={[styles.body, { color: colors.danger }]}>
            {error ?? "Bird not found."}
          </Text>

          <Pressable onPress={refresh}>
            <Text style={[styles.body, { color: colors.primary }]}>
              Try again
            </Text>
          </Pressable>
        </View>
      </Screen>
    );
  }

  const sex =
    bird.sex === "male" ? "Male" : bird.sex === "female" ? "Female" : null;

  return (
    <Screen>
      <View style={styles.container}>
        {/* Profile photograph */}

        <View
          style={[
            styles.photoContainer,
            {
              backgroundColor: colors.primaryLight,
              borderColor: colors.border,
            },
          ]}
        >
          {bird.photoUri ? (
            <Image
              source={{ uri: bird.photoUri }}
              style={styles.photo}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholder}>
              <Feather size={64} strokeWidth={1.2} color={colors.primary} />

              <Text style={[styles.placeholderText, { color: colors.primary }]}>
                No photograph yet
              </Text>
            </View>
          )}
        </View>

        {/* Bird identity */}

        <View style={styles.identity}>
          <Text style={[styles.name, { color: colors.primary }]}>
            {bird.name}
          </Text>

          <Text style={[styles.species, { color: colors.text }]}>
            {bird.species}
          </Text>

          <Text
            style={[styles.scientificName, { color: colors.textSecondary }]}
          >
            {bird.scientificName}
          </Text>
        </View>

        {/* Identification */}

        <SectionCard title="Identification" icon={Fingerprint}>
          <InfoRow label="Sex" value={sex} />

          <InfoRow label="Hatch date" value={formatDate(bird.hatchDate)} />

          <InfoRow
            label="Age"
            value={bird.hatchDate ? formatBirdAge(bird.hatchDate) : null}
          />

          <InfoRow label="Ring number" value={bird.ringNumber} />

          <InfoRow label="Microchip" value={bird.microchipNumber} last />
        </SectionCard>

        {/* Flying weight */}

        <SectionCard
          title="Flying weight"
          icon={Scale}
          action={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage flying weight"
              hitSlop={12}
              onPress={() =>
                navigation.navigate("FlyingWeight", {
                  birdId: bird.id,
                  birdName: bird.name,
                })
              }
              style={styles.manageButton}
            >
              <Text style={[styles.manageText, { color: colors.primary }]}>
                Manage
              </Text>

              <ChevronRight size={17} color={colors.primary} />
            </Pressable>
          }
        >
          {flyingWeight ? (
            <View style={styles.weightContainer}>
              <Text style={[styles.weight, { color: colors.primary }]}>
                {flyingWeight.weight}

                <Text style={styles.weightUnit}> g</Text>
              </Text>

              <Text
                style={[styles.weightDate, { color: colors.textSecondary }]}
              >
                Since {formatDate(flyingWeight.startDate)}
              </Text>

              {flyingWeight.notes && (
                <Text
                  style={[styles.weightNotes, { color: colors.textSecondary }]}
                >
                  {flyingWeight.notes}
                </Text>
              )}
            </View>
          ) : (
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              No flying weight recorded yet.
            </Text>
          )}
        </SectionCard>

        {/* Deworming */}

        <SectionCard
          title="Deworming"
          icon={Pill}
          action={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage deworming"
              hitSlop={12}
              onPress={() =>
                navigation.navigate("Deworming", {
                  birdId: bird.id,
                  birdName: bird.name,
                })
              }
              style={styles.manageButton}
            >
              <Text style={[styles.manageText, { color: colors.primary }]}>
                Manage
              </Text>

              <ChevronRight size={17} color={colors.primary} />
            </Pressable>
          }
        >
          {dewormingLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : dewormingError ? (
            <Text style={[styles.body, { color: colors.danger }]}>
              {dewormingError}
            </Text>
          ) : latestRecord ? (
            <View>
              <InfoRow
                label="Last treatment"
                value={formatDate(latestRecord.date)}
              />

              <InfoRow label="Product" value={latestRecord.productName} />

              <InfoRow
                label="Next treatment"
                value={formatDate(nextTreatmentDate)}
                last
              />

              <View style={styles.badgeContainer}>
                <DewormingBadge treatmentStatus={treatmentStatus} />
              </View>
            </View>
          ) : (
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              No treatments recorded yet.
            </Text>
          )}
        </SectionCard>

        {/* Personal notes */}

        <SectionCard title="Personal notes" icon={NotebookPen}>
          <Text
            style={[
              styles.body,
              {
                color: bird.notes ? colors.text : colors.textSecondary,
              },
            ]}
          >
            {bird.notes || "No notes added yet."}
          </Text>
        </SectionCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },

  photoContainer: {
    width: "100%",
    aspectRatio: 1.55,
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
    fontSize: fontSizes.sm,
  },

  identity: {
    alignItems: "center",
    gap: spacing.xxs,
    marginBottom: spacing.xs,
  },

  name: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.display,
  },

  species: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.lg,
  },

  scientificName: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    fontStyle: "italic",
  },

  manageButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: spacing.xxs,
  },

  manageText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  weightContainer: {
    gap: spacing.xxs,
  },

  weight: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.display,
  },

  weightUnit: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.lg,
  },

  weightDate: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },

  weightNotes: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 20,
    marginTop: spacing.xs,
  },

  badgeContainer: {
    marginTop: spacing.sm,
  },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 23,
  },

  loader: {
    marginTop: spacing.xxxl,
  },

  errorContainer: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xxxl,
  },
});
