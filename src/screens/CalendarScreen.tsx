import { Text } from "react-native";

import Screen from "../components/ui/Screen";
import { useTheme } from "../hooks/useTheme";
import { fonts, fontSizes } from "../theme/typography";

export default function CalendarScreen() {
  const { colors } = useTheme();

  return (
    <Screen>
      <Text
        style={{
          fontFamily: fonts.heading,
          fontSize: fontSizes.xxxl,
          color: colors.text,
        }}
      >
        Calendar
      </Text>
    </Screen>
  );
}
