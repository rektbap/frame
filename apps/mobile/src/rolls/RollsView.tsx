// Presentational rolls list: header + loading / error / empty / ready states with
// pull-to-refresh. It takes the whole view state as props so the live screen
// (app/(app)/index.tsx) and the dev preview (app/dev-preview.tsx) render the
// exact same UI — the preview just feeds fixtures instead of Supabase.
import type { ReactNode } from "react";
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/ThemeProvider";
import { withAlpha } from "@/theme/color";
import { textStyle } from "@/theme/theme";
import { RollCard } from "./RollCard";
import type { RollRow } from "./rows";

export type RollsPhase = "loading" | "error" | "ready";

export type RollsViewProps = {
  phase: RollsPhase;
  rows: RollRow[];
  error: string | null;
  refreshing: boolean;
  onRefresh: () => void;
  // Optional top-right affordance (e.g. upload + sign out). The dev preview passes none.
  headerAction?: ReactNode;
  // Optional CTA rendered inside the empty state (e.g. an upload button).
  emptyAction?: ReactNode;
};

function Header({ action }: { action?: ReactNode }) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View style={{ marginBottom: theme.space[4] }}>
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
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
          <Text
            style={[
              textStyle("caption", "semibold"),
              { color: c.textMuted, letterSpacing: 1.5, textTransform: "uppercase" },
            ]}
          >
            Your film room
          </Text>
        </View>
        {action}
      </View>
      <Text style={[textStyle("h2", "bold"), { color: c.text, marginTop: theme.space[2] }]}>
        Your rolls
      </Text>
      <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
        Review the moments that changed the round.
      </Text>
    </View>
  );
}

function ErrorBanner({ message }: { message: string }) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: withAlpha(c.semantic.danger, 0.3),
        backgroundColor: withAlpha(c.semantic.danger, 0.08),
        borderRadius: theme.radii.control,
        padding: theme.space[3],
        marginBottom: theme.space[4],
        gap: theme.space[1],
      }}
    >
      <Text style={[textStyle("compact", "semibold"), { color: c.semantic.danger }]}>
        Could not load your rolls
      </Text>
      <Text style={[textStyle("caption"), { color: c.semantic.danger }]}>{message}</Text>
      <Text style={[textStyle("caption"), { color: c.textMuted }]}>
        Pull down to try again.
      </Text>
    </View>
  );
}

function EmptyState({ action }: { action?: ReactNode }) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.surface,
        borderRadius: theme.radii.large,
        padding: theme.space[5],
        gap: theme.space[3],
      }}
    >
      <Text style={[textStyle("h3", "bold"), { color: c.text }]}>
        Your first roll starts here
      </Text>
      <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
        Upload a sparring clip from your phone to get a roll review — the key
        moments, the likely cause, and one clear training focus for next class.
      </Text>
      {action}
    </View>
  );
}

function LoadingState() {
  const theme = useTheme();
  return (
    <View style={{ paddingVertical: theme.space[6], alignItems: "center" }}>
      <ActivityIndicator color={theme.colors.accent} />
    </View>
  );
}

export function RollsView({
  phase,
  rows,
  error,
  refreshing,
  onRefresh,
  headerAction,
  emptyAction,
}: RollsViewProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.canvas }}
      contentContainerStyle={{
        paddingHorizontal: theme.space[4],
        paddingTop: insets.top + theme.space[4],
        paddingBottom: insets.bottom + theme.space[6],
        flexGrow: 1,
      }}
      data={rows}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => <RollCard row={item} />}
      ItemSeparatorComponent={() => <View style={{ height: theme.space[3] }} />}
      ListHeaderComponent={
        <View>
          <Header action={headerAction} />
          {phase === "error" && error ? <ErrorBanner message={error} /> : null}
        </View>
      }
      ListEmptyComponent={
        phase === "loading" ? (
          <LoadingState />
        ) : phase === "ready" ? (
          <EmptyState action={emptyAction} />
        ) : undefined
      }
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={c.accent}
          colors={[c.accent]}
          progressBackgroundColor={c.surface}
        />
      }
    />
  );
}
