import type { Behaviour, Responsiveness } from "../types";

import type { ChoiceOption } from "../components/ui/ChoiceSelector";

export const behaviourOptions: ChoiceOption<Behaviour>[] = [
  {
    label: "Calm",
    value: "calm",
  },
  {
    label: "Alert",
    value: "alert",
  },
  {
    label: "Restless",
    value: "restless",
  },
  {
    label: "Agitated",
    value: "agitated",
  },
  {
    label: "Lethargic",
    value: "lethargic",
  },
  {
    label: "Other",
    value: "other",
  },
];

export const responsivenessOptions: ChoiceOption<Responsiveness>[] = [
  {
    label: "Excellent",
    value: "excellent",
  },
  {
    label: "Good",
    value: "good",
  },
  {
    label: "Average",
    value: "average",
  },
  {
    label: "Poor",
    value: "poor",
  },
  {
    label: "Very poor",
    value: "very_poor",
  },
];

export function getBehaviourLabel(value: Behaviour | null): string {
  return (
    behaviourOptions.find((option) => option.value === value)?.label ??
    "Not recorded"
  );
}

export function getResponsivenessLabel(value: Responsiveness | null): string {
  return (
    responsivenessOptions.find((option) => option.value === value)?.label ??
    "Not recorded"
  );
}
