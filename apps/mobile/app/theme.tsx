import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { envStatus } from "@/env";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

function Swatch({
  label,
  color,
  textColor,
}: {
  label: string;
  color: string;
  textColor: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        backgroundColor: color,
        borderColor: theme.colors.border,
        borderWidth: 1,
        borderRadius: theme.radii.control,
        paddingVertical: theme.space[3],
        paddingHorizontal: theme.space[2],
        minWidth: 92,
        flexGrow: 1,
      }}
    >
      <Text style={[textStyle("caption", "medium"), { color: textColor }]}>
        {label}
      </Text>
      <Text style={[textStyle("caption"), { color: textColor, opacity: 0.8 }]}>
        {color}
      </Text>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text
        style={[
          textStyle("compact", "semibold"),
          { color: theme.colors.textSecondary },
        ]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function ThemeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;

  return (
    <ScrollView
      style={{ backgroundColor: c.canvas }}
      contentContainerStyle={{
        padding: theme.space[4],
        paddingBottom: insets.bottom + theme.space[6],
        gap: theme.space[5],
      }}
    >
      <Section title={`Belt accent — ${theme.belt}`}>
        <View style={{ flexDirection: "row", gap: theme.space[1] }}>
          <Swatch label="accent" color={c.accent} textColor={c.accentText} />
          <Swatch label="accentText" color={c.accentText} textColor={c.accent} />
        </View>
      </Section>

      <Section title="Surfaces">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space[1] }}>
          <Swatch label="canvas" color={c.canvas} textColor={c.text} />
          <Swatch label="surface" color={c.surface} textColor={c.text} />
          <Swatch label="surfaceRaised" color={c.surfaceRaised} textColor={c.text} />
        </View>
      </Section>

      <Section title="Semantic">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.space[1] }}>
          <Swatch label="success" color={c.semantic.success} textColor={c.canvas} />
          <Swatch label="warning" color={c.semantic.warning} textColor={c.canvas} />
          <Swatch label="danger" color={c.semantic.danger} textColor={c.canvas} />
          <Swatch label="info" color={c.semantic.info} textColor={c.canvas} />
        </View>
      </Section>

      <Section title="Type scale (Inter)">
        <View style={{ gap: theme.space[1] }}>
          <Text style={[textStyle("h2", "bold"), { color: c.text }]}>Heading</Text>
          <Text style={[textStyle("body"), { color: c.text }]}>
            Body — upload a roll, find the key moments.
          </Text>
          <Text style={[textStyle("caption"), { color: c.textMuted }]}>
            Caption — visibility notes live here.
          </Text>
        </View>
      </Section>

      <Section title="Public env (presence only)">
        <View style={{ gap: theme.space[1] }}>
          {Object.entries(envStatus).map(([key, present]) => (
            <Text key={key} style={[textStyle("compact"), { color: c.textSecondary }]}>
              {key}:{" "}
              <Text style={{ color: present ? c.semantic.success : c.textMuted }}>
                {present ? "set" : "unset"}
              </Text>
            </Text>
          ))}
        </View>
      </Section>
    </ScrollView>
  );
}
