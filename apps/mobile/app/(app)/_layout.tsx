// Authed group. The belt accent (Phase 2 behavior) applies inside the app; only
// the auth group pins to the fixed purple. Reading the belt from the signed-in
// profile is Phase 4 — the accent is still selectable on the home screen for now.
import { Stack } from "expo-router";

import { useTheme } from "@/theme/ThemeProvider";

export default function AppLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.header },
        headerTintColor: theme.colors.text,
        headerTitleStyle: { fontFamily: theme.fontFamily.semibold },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
      }}
    >
      <Stack.Screen name="index" options={{ title: "MatReplay" }} />
      <Stack.Screen name="theme" options={{ title: "Theme tokens" }} />
    </Stack>
  );
}
