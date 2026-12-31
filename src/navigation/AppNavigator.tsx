import { Pressable } from "react-native";

import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
} from "@react-navigation/native";

import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { StatusBar } from "expo-status-bar";

import { Pencil } from "lucide-react-native";

import BottomTabNavigator from "./BottomTabNavigator";

import SettingsScreen from "../screens/SettingsScreen";
import BirdProfileScreen from "../screens/BirdProfileScreen";
import EditBirdProfileScreen from "../screens/EditBirdProfileScreen";
import FlyingWeightScreen from "../screens/FlyingWeightScreen";
import DewormingScreen from "../screens/DewormingScreen";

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
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen name="Settings" component={SettingsScreen} />

        <Stack.Screen
          name="BirdProfile"
          component={BirdProfileScreen}
          options={({ navigation, route }) => ({
            title: "Bird profile",

            headerRight: () => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit bird profile"
                hitSlop={12}
                onPress={() =>
                  navigation.navigate("EditBirdProfile", {
                    birdId: route.params.birdId,
                  })
                }
                style={{
                  padding: 8,
                  marginRight: 4,
                }}
              >
                <Pencil size={21} strokeWidth={1.8} color={colors.primary} />
              </Pressable>
            ),
          })}
        />

        <Stack.Screen
          name="EditBirdProfile"
          component={EditBirdProfileScreen}
          options={{
            title: "Edit profile",
          }}
        />

        <Stack.Screen
          name="FlyingWeight"
          component={FlyingWeightScreen}
          options={{
            title: "Flying weight",
          }}
        />

        <Stack.Screen
          name="Deworming"
          component={DewormingScreen}
          options={{
            title: "Deworming",
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
