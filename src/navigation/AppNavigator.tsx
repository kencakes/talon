import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";

import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { StatusBar } from "expo-status-bar";

import BottomTabNavigator from "./BottomTabNavigator";
import SettingsScreen from "../screens/SettingsScreen";
import BirdProfileScreen from "../screens/BirdProfileScreen";

import type { RootStackParamList } from "./types";

import { useTheme } from "../hooks/useTheme";
import { fonts } from "../theme/typography";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { colors, isDark } = useTheme();

  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  const navigationTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: colors.background,
          },

          headerTintColor: colors.primary,

          headerTitleStyle: {
            fontFamily: fonts.heading,
            fontSize: 22,
          },

          headerShadowVisible: false,

          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen
          name="MainTabs"
          component={BottomTabNavigator}
          options={{ headerShown: false }}
        />

        <Stack.Screen name="Settings" component={SettingsScreen} />

        <Stack.Screen
          name="BirdProfile"
          component={BirdProfileScreen}
          options={{
            title: "Bird profile",
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
