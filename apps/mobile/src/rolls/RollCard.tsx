// A single roll card: poster, title, meta line, status badge, and the
// status-dependent action (view the review when completed, retry when failed).
// Presentational — the view-model (RollRow) is shaped in ./rows.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Link } from "expo-router";

import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";
import { StatusBadge } from "./StatusBadge";
import { retryAnalysis } from "./actions";
import { metaParts, type RollRow } from "./rows";

// On-brand "frame" corner brackets over a flat surface. No poster frame is
// extracted server-side, so this is an honest placeholder, not a fake still.
function RollPoster() {
  const theme = useTheme();
  const c = theme.colors;
  const bracket = {
    position: "absolute" as const,
    width: 14,
    height: 14,
    borderColor: c.borderStrong,
  };
  return (
    <View
      style={{
        width: 84,
        aspectRatio: 16 / 9,
        borderRadius: theme.radii.control,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surfaceRaised,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          ...bracket,
          top: 8,
          left: 8,
          borderLeftWidth: 2,
          borderTopWidth: 2,
        }}
      />
      <View
        style={{
          ...bracket,
          bottom: 8,
          right: 8,
          borderRightWidth: 2,
          borderBottomWidth: 2,
        }}
      />
    </View>
  );
}

export function RollCard({ row }: { row: RollRow }) {
  const theme = useTheme();
  const c = theme.colors;
  const [busy, setBusy] = useState(false);
  const [retryNote, setRetryNote] = useState<string | null>(null);

  async function onRetry() {
    setBusy(true);
    setRetryNote(null);
    const res = await retryAnalysis(row.id);
    setBusy(false);
    if (!res.ok) setRetryNote(res.message);
  }

  return (
    <View
      style={{
        flexDirection: "row",
        gap: theme.space[3],
        backgroundColor: c.surface,
        borderColor: c.border,
        borderWidth: 1,
        borderRadius: theme.radii.card,
        padding: theme.space[3],
      }}
    >
      <RollPoster />

      <View style={{ flex: 1, minWidth: 0, gap: theme.space[2] }}>
        <View style={{ flexDirection: "row", gap: theme.space[2] }}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <Text
              numberOfLines={1}
              style={[textStyle("body", "semibold"), { color: c.text }]}
            >
              {row.title}
            </Text>
            <Text
              numberOfLines={2}
              style={[textStyle("caption"), { color: c.textSecondary }]}
            >
              {metaParts(row).join("  ·  ")}
            </Text>
          </View>
          <StatusBadge status={row.status} />
        </View>

        {row.status === "processing" && (
          <Text style={[textStyle("caption"), { color: c.textMuted }]}>
            Analyzing — this can take a little while.
          </Text>
        )}

        {row.status === "failed" && row.errorMessage && (
          <Text style={[textStyle("caption"), { color: c.semantic.danger }]}>
            {row.errorMessage}
          </Text>
        )}

        {/* Action row — only completed and failed rolls act from here. */}
        {row.status === "completed" && (
          <Link href={`/videos/${row.id}`} asChild>
            <Pressable accessibilityRole="button" hitSlop={6}>
              <Text style={[textStyle("compact", "semibold"), { color: c.link }]}>
                View review
              </Text>
            </Pressable>
          </Link>
        )}

        {row.status === "failed" && (
          <View style={{ gap: theme.space[1] }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: busy, busy }}
              disabled={busy}
              onPress={onRetry}
              style={{
                alignSelf: "flex-start",
                borderWidth: 1,
                borderColor: c.borderStrong,
                borderRadius: theme.radii.control,
                paddingHorizontal: theme.space[3],
                paddingVertical: theme.space[1],
                opacity: busy ? 0.6 : 1,
              }}
            >
              <Text
                style={[textStyle("compact", "medium"), { color: c.textSecondary }]}
              >
                {busy ? "Starting…" : "Retry analysis"}
              </Text>
            </Pressable>
            {retryNote && (
              <Text style={[textStyle("caption"), { color: c.textMuted }]}>
                {retryNote}
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
}
