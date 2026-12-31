import { SafeAreaProvider } from "react-native-safe-area-context";

import { SQLiteProvider } from "expo-sqlite";

import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";

import {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from "@expo-google-fonts/fraunces";

import { ThemeProvider } from "./src/context/ThemeContext";

import AppNavigator from "./src/navigation/AppNavigator";

import { databaseName, initializeDatabase } from "./src/database/database";

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <SQLiteProvider databaseName={databaseName} onInit={initializeDatabase}>
          <AppNavigator />
        </SQLiteProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
