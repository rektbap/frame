import { BELT_LEVELS } from "@frame/core/constants";
import { Link } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthProvider";
import { useBelt, useTheme } from "@/theme/ThemeProvider";
import { textStyle, type BeltSelection } from "@/theme/theme";

const BELT_OPTIONS: BeltSelection[] = ["unset", ...BELT_LEVELS];

function beltLabel(belt: BeltSelection): string {
  return belt === "unset" ? "None" : belt[0].toUpperCase() + belt.slice(1);
}

export default function HomeScreen() {
  const theme = useTheme();
  const { belt, setBelt } = useBelt();
  const { user, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  return (
    <ScrollView
      style={{ backgroundColor: c.canvas }}
      contentContainerStyle={{
        padding: theme.space[4],
        paddingBottom: insets.bottom + theme.space[6],
        gap: theme.space[4],
      }}
    >
      {/* Accent rule + title */}
      <View style={{ gap: theme.space[1] }}>
        <View
          style={{
            width: 40,
            height: 4,
            borderRadius: theme.radii.pill,
            backgroundColor: c.accent,
            marginBottom: theme.space[2],
          }}
        />
        <Text style={[textStyle("display", "bold"), { color: c.text }]}>
          MatReplay
        </Text>
        <Text style={[textStyle("h3"), { color: c.textSecondary }]}>
          AI roll review for BJJ.
        </Text>
      </View>

      {/* Belt accent demo */}
      <View
        style={{
          backgroundColor: c.surface,
          borderColor: c.border,
          borderWidth: 1,
          borderRadius: theme.radii.card,
          padding: theme.space[4],
          gap: theme.space[3],
        }}
      >
        <Text style={[textStyle("compact", "semibold"), { color: c.text }]}>
          Accent follows your belt
        </Text>
        <Text style={[textStyle("compact"), { color: c.textMuted }]}>
          The accent is read from the shared belt map. Reading it from your
          profile is Phase 4; for now, tap a rank.
        </Text>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: theme.space[1],
          }}
        >
          {BELT_OPTIONS.map((option) => {
            const selected = option === belt;
            return (
              <Pressable
                key={option}
                onPress={() => setBelt(option)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{
                  paddingVertical: theme.space[1],
                  paddingHorizontal: theme.space[3],
                  borderRadius: theme.radii.pill,
                  borderWidth: 1,
                  borderColor: selected ? c.accent : c.border,
                  backgroundColor: selected ? c.accent : "transparent",
                }}
              >
                <Text
                  style={[
                    textStyle("compact", "medium"),
                    { color: selected ? c.accentText : c.textSecondary },
                  ]}
                >
                  {beltLabel(option)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Navigation proof */}
      <Link href="/theme" asChild>
        <Pressable
          accessibilityRole="button"
          style={{
            backgroundColor: c.accent,
            borderRadius: theme.radii.control,
            paddingVertical: theme.space[3],
            alignItems: "center",
          }}
        >
          <Text style={[textStyle("body", "semibold"), { color: c.accentText }]}>
            Open theme tokens
          </Text>
        </Pressable>
      </Link>

      {/* Temporary sign-out — the real Settings screen is Phase 7. */}
      <Pressable
        onPress={() => void signOut()}
        accessibilityRole="button"
        style={{
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: theme.radii.control,
          paddingVertical: theme.space[3],
          alignItems: "center",
        }}
      >
        <Text style={[textStyle("body", "semibold"), { color: c.textSecondary }]}>
          Sign out
        </Text>
      </Pressable>

      <Text style={[textStyle("caption"), { color: c.textMuted }]}>
        {user?.email ? `Signed in as ${user.email}` : "Signed in."}
      </Text>
    </ScrollView>
  );
}
