import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type TextInputProps,
} from "react-native";

import { useState } from "react";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = TextInputProps & {
  label: string;
  error?: string;
};

export default function FormInput({
  label,
  error,
  multiline,
  style,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const { colors } = useTheme();

  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        selectionColor={colors.primary}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          {
            backgroundColor: colors.background,
            color: colors.text,
            borderColor: error
              ? colors.danger
              : focused
                ? colors.primary
                : colors.border,
          },
          multiline && styles.multiline,
          style,
        ]}
      />

      {error && (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
  },

  multiline: {
    minHeight: 130,
    textAlignVertical: "top",
  },

  error: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },
});
