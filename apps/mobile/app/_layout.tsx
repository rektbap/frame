// Import only the four weights we use (via per-weight subpaths) so Metro doesn't
// bundle every Inter face. These match fontFamily in src/theme/theme.ts.
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { brand } from "@frame/core/tokens";
import { useFonts } from "expo-font";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { ThemeProvider } from "@/theme/ThemeProvider";

// Blank dark canvas shown while fonts and the persisted session load. Uses the
// raw token (no theme/provider dependency) so it can render before they mount.
function Splash() {
  return <View style={{ flex: 1, backgroundColor: brand.canvas }} />;
}

// Route guard: redirect unauthenticated users to the auth group, and signed-in
// users away from it, once the session has loaded.
function RootNavigator() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === "(auth)";
    // Dev-only: let the fixture/preview screens (dev-preview, dev-upload-preview)
    // render without a session so the UI is reviewable without live credentials.
    // Inert in production builds (the screens themselves also redirect if !__DEV__).
    const inDevPreview = __DEV__ && segments[0]?.startsWith("dev-");
    if (!session && !inAuthGroup && !inDevPreview) {
      router.replace("/login");
    } else if (session && inAuthGroup) {
      router.replace("/");
    }
  }, [session, loading, segments, router]);

  if (loading) return <Splash />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(app)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  // Hold the UI until fonts resolve (or fail) so text never flashes a fallback.
  if (!fontsLoaded && !fontError) {
    return <Splash />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
