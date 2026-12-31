import { View, StyleSheet } from "react-native";

import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import {
  House,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Feather,
  type LucideIcon,
} from "lucide-react-native";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { BottomTabParamList } from "./types";

import { useTheme } from "../hooks/useTheme";
import { fonts } from "../theme/typography";

import DashboardScreen from "../screens/DashboardScreen";
import DailyLogScreen from "../screens/DailyLogScreen";
import CalendarScreen from "../screens/CalendarScreen";
import StatisticsScreen from "../screens/StatisticsScreen";
import BirdsScreen from "../screens/BirdsScreen";

const Tab = createBottomTabNavigator<BottomTabParamList>();

const icons: Record<keyof BottomTabParamList, LucideIcon> = {
  Home: House,
  DailyLog: BookOpen,
  Calendar: CalendarDays,
  Statistics: ChartNoAxesCombined,
  Birds: Feather,
};

export default function BottomTabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,

        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 68 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 5,
          elevation: 0,
          shadowOpacity: 0,
        },

        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 11,
        },

        tabBarLabelPosition: "below-icon",

        tabBarIcon: ({ focused, color }) => {
          const Icon = icons[route.name];

          return (
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: focused
                    ? colors.primaryLight
                    : "transparent",
                },
              ]}
            >
              <Icon size={22} strokeWidth={focused ? 2 : 1.6} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />

      <Tab.Screen
        name="DailyLog"
        component={DailyLogScreen}
        options={{ title: "Daily log" }}
      />

      <Tab.Screen name="Calendar" component={CalendarScreen} />

      <Tab.Screen name="Statistics" component={StatisticsScreen} />

      <Tab.Screen name="Birds" component={BirdsScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  iconContainer: {
    width: 46,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
