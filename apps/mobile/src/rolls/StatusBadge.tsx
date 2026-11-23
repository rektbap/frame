// Native status badge: a dot + label on a translucent fill of the status color.
// Colors come straight from the shared status tokens (theme.colors.status) — the
// same values the web badge uses — so nothing is hardcoded here.
import { Text, View } from "react-native";
import type { VideoStatus } from "@frame/core/constants";

import { useTheme } from "@/theme/ThemeProvider";
import { withAlpha } from "@/theme/color";
import { textStyle } from "@/theme/theme";

const LABELS: Record<VideoStatus, string> = {
  uploaded: "Uploaded",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

export function StatusBadge({ status }: { status: VideoStatus }) {
  const theme = useTheme();
  const color = theme.colors.status[status];
  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={`Status: ${LABELS[status]}`}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[1],
        alignSelf: "flex-start",
        paddingHorizontal: theme.space[2],
        paddingVertical: 3,
        borderRadius: theme.radii.pill,
        backgroundColor: withAlpha(color, 0.14),
      }}
    >
      <View
        style={{ width: 6, height: 6, borderRadius: theme.radii.pill, backgroundColor: color }}
      />
      <Text style={[textStyle("caption", "medium"), { color }]}>{LABELS[status]}</Text>
    </View>
  );
}
