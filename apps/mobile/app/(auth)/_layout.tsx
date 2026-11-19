// Auth group: login / signup / reset. Headerless — each screen renders its own
// title via AuthScaffold, on the fixed brand-purple accent (belt-independent).
import { Stack } from "expo-router";

import { useTheme } from "@/theme/ThemeProvider";

export default function AuthLayout() {
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
        animation: "fade",
      }}
    />
  );
}
