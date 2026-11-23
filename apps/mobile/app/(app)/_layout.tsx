// Authed group. The belt accent follows the signed-in profile (ProfileBeltSync),
// not a manual picker — only the auth group pins to the fixed purple. The rolls
// list owns its own in-screen header, so its native header is hidden; the report
// stub and theme preview keep the themed native header.
import { Stack } from "expo-router";

import { ProfileBeltSync } from "@/profile/ProfileBeltSync";
import { useTheme } from "@/theme/ThemeProvider";

export default function AppLayout() {
  const theme = useTheme();
  return (
    <>
      <ProfileBeltSync />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.header },
          headerTintColor: theme.colors.text,
          headerTitleStyle: { fontFamily: theme.fontFamily.semibold },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="upload" options={{ title: "Upload a roll" }} />
        <Stack.Screen name="videos/[id]" options={{ title: "Roll review" }} />
        <Stack.Screen name="theme" options={{ title: "Theme tokens" }} />
      </Stack>
    </>
  );
}
