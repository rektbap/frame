// Report screen — placeholder. The full native report (video player, moment
// timeline, insight cards, feedback) is Phase 6. For now completed rolls link
// here so the navigation path exists and is reviewable; it shows which roll was
// opened and sets expectations honestly.
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  return (
    <ScrollView
      style={{ backgroundColor: c.canvas }}
      contentContainerStyle={{
        padding: theme.space[4],
        paddingBottom: insets.bottom + theme.space[6],
        gap: theme.space[3],
      }}
    >
      <View
        style={{
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          borderRadius: theme.radii.card,
          padding: theme.space[4],
          gap: theme.space[2],
        }}
      >
        <Text style={[textStyle("h3", "bold"), { color: c.text }]}>
          Roll review coming soon
        </Text>
        <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
          The full review — video player, the moments that changed the round,
          insight cards and feedback — arrives in the next update.
        </Text>
        <Text style={[textStyle("caption"), { color: c.textMuted }]}>
          Roll ID: {id ?? "unknown"}
        </Text>
      </View>
    </ScrollView>
  );
}
