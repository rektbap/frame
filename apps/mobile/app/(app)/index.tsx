// Rolls list — the mobile equivalent of the web dashboard. Fetches the signed-in
// user's videos (RLS-scoped) via the authed Supabase client, polls while any roll
// is in progress, and supports pull-to-refresh. All list UI lives in <RollsView>.
import { Pressable, Text } from "react-native";

import { useAuth } from "@/auth/AuthProvider";
import { RollsView } from "@/rolls/RollsView";
import { useRolls } from "@/rolls/useRolls";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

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

export default function RollsScreen() {
  const { phase, rows, error, refreshing, refresh } = useRolls();
  return (
    <RollsView
      phase={phase}
      rows={rows}
      error={error}
      refreshing={refreshing}
      onRefresh={refresh}
      headerAction={<SignOutButton />}
    />
  );
}
