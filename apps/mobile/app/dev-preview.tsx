// DEV-ONLY preview of the rolls list. Without live Supabase credentials the real
// list sits behind the auth + config guards, so this screen renders <RollsView>
// from sample fixtures to verify the card, status badges, states and the
// pull-to-refresh gesture. It is gated to __DEV__ (redirects otherwise) and the
// root guard only lets it through in dev — it ships inert in production builds.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect } from "expo-router";

import { RollsView, type RollsPhase } from "@/rolls/RollsView";
import { fixtureRows } from "@/rolls/fixtures";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

type PreviewMode = "ready" | "loading" | "empty" | "error";

const MODES: { key: PreviewMode; label: string }[] = [
  { key: "ready", label: "Loaded" },
  { key: "loading", label: "Loading" },
  { key: "empty", label: "Empty" },
  { key: "error", label: "Error" },
];

function viewPropsFor(mode: PreviewMode) {
  switch (mode) {
    case "loading":
      return { phase: "loading" as RollsPhase, rows: [], error: null };
    case "empty":
      return { phase: "ready" as RollsPhase, rows: [], error: null };
    case "error":
      return {
        phase: "error" as RollsPhase,
        rows: [],
        error: "Network request failed. Check your connection and try again.",
      };
    case "ready":
    default:
      return { phase: "ready" as RollsPhase, rows: fixtureRows, error: null };
  }
}

export default function DevPreviewScreen() {
  if (!__DEV__) return <Redirect href="/login" />;
  return <DevPreview />;
}

function DevPreview() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  const [mode, setMode] = useState<PreviewMode>("ready");
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 900);
  };

  const props = viewPropsFor(mode);

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <RollsView
        phase={props.phase}
        rows={props.rows}
        error={props.error}
        refreshing={refreshing}
        onRefresh={onRefresh}
      />
      {/* Floating dev control bar — state switcher, not part of the real screen. */}
      <View
        style={{
          position: "absolute",
          left: theme.space[3],
          right: theme.space[3],
          bottom: insets.bottom + theme.space[2],
          flexDirection: "row",
          flexWrap: "wrap",
          gap: theme.space[1],
          padding: theme.space[2],
          borderRadius: theme.radii.card,
          borderWidth: 1,
          borderColor: c.borderStrong,
          backgroundColor: c.surfaceRaised,
          alignItems: "center",
        }}
      >
        <Text style={[textStyle("caption", "semibold"), { color: c.textMuted, marginRight: 4 }]}>
          DEV
        </Text>
        {MODES.map((m) => {
          const selected = m.key === mode;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setMode(m.key)}
              style={{
                paddingHorizontal: theme.space[2],
                paddingVertical: theme.space[1],
                borderRadius: theme.radii.pill,
                backgroundColor: selected ? c.accent : "transparent",
                borderWidth: 1,
                borderColor: selected ? c.accent : c.border,
              }}
            >
              <Text
                style={[
                  textStyle("caption", "medium"),
                  { color: selected ? c.accentText : c.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
