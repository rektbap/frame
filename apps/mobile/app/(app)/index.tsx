// Rolls list — the mobile equivalent of the web dashboard. Fetches the signed-in
// user's videos (RLS-scoped) via the authed Supabase client, polls while any roll
// is in progress, and supports pull-to-refresh. All list UI lives in <RollsView>.
import { Pressable, Text, View } from "react-native";
import { Link } from "expo-router";

import { useAuth } from "@/auth/AuthProvider";
import { RollsView } from "@/rolls/RollsView";
import { useRolls } from "@/rolls/useRolls";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

// Accent "Upload" pill — the primary way into the upload flow (Phase 5).
function UploadButton() {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <Link href="/upload" asChild>
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        style={{
          backgroundColor: c.accent,
          borderRadius: theme.radii.pill,
          paddingHorizontal: theme.space[3],
          paddingVertical: theme.space[1],
        }}
      >
        <Text style={[textStyle("caption", "semibold"), { color: c.accentText }]}>
          Upload
        </Text>
      </Pressable>
    </Link>
  );
}

// Temporary sign-out until the Settings screen (Phase 7). The rolls list hides
// the native header, so this lives in the in-screen header's top-right slot.
function SignOutButton() {
  const theme = useTheme();
  const { signOut } = useAuth();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => void signOut()}
      hitSlop={8}
      style={{
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radii.pill,
        paddingHorizontal: theme.space[3],
        paddingVertical: theme.space[1],
      }}
    >
      <Text style={[textStyle("caption", "medium"), { color: theme.colors.textSecondary }]}>
        Sign out
      </Text>
    </Pressable>
  );
}

function HeaderActions() {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space[1] }}>
      <UploadButton />
      <SignOutButton />
    </View>
  );
}

// Accent CTA shown in the empty state so a first-time user has an obvious path in.
function EmptyUploadCta() {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <Link href="/upload" asChild>
      <Pressable
        accessibilityRole="button"
        style={{
          alignSelf: "flex-start",
          backgroundColor: c.accent,
          borderRadius: theme.radii.control,
          paddingHorizontal: theme.space[4],
          paddingVertical: theme.space[2],
        }}
      >
        <Text style={[textStyle("compact", "semibold"), { color: c.accentText }]}>
          Upload a roll
        </Text>
      </Pressable>
    </Link>
  );
}

export default function RollsScreen() {
  const { phase, rows, error, refreshing, refresh } = useRolls();
  return (
    <RollsView
      phase={phase}
      rows={rows}
      error={error}
      refreshing={refreshing}
      onRefresh={refresh}
      headerAction={<HeaderActions />}
      emptyAction={<EmptyUploadCta />}
    />
  );
}
