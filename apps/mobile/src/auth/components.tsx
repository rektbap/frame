// Shared building blocks for the auth screens (login / signup / reset). These
// deliberately use the FIXED brand purple accent (marketing.purple), not the
// belt accent — auth/marketing surfaces are belt-independent, matching the web.
import { forwardRef, type ComponentRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";

import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

// The purple accent + legible on-accent text, read from tokens. Centralized so
// every auth control stays consistent and belt-independent.
export function useAuthAccent() {
  const theme = useTheme();
  return {
    accent: theme.colors.marketing.purple,
    accentText: theme.colors.text, // near-white, high contrast on purple
  };
}

export function AuthScaffold({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { accent } = useAuthAccent();
  const c = theme.colors;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.canvas }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ backgroundColor: c.canvas }}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: theme.space[4],
          paddingTop: insets.top + theme.space[6],
          paddingBottom: insets.bottom + theme.space[6],
          gap: theme.space[5],
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: theme.space[1] }}>
          {/* Purple accent rule — the belt-independent marketing accent. */}
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: theme.radii.pill,
              backgroundColor: accent,
              marginBottom: theme.space[2],
            }}
          />
          <Text style={[textStyle("h1", "bold"), { color: c.text }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[textStyle("body"), { color: c.textSecondary }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={{ gap: theme.space[3] }}>{children}</View>

        {footer ? <View style={{ gap: theme.space[2] }}>{footer}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
};

export const TextField = forwardRef<ComponentRef<typeof TextInput>, TextFieldProps>(
  function TextField({ label, error, ...rest }, ref) {
    const theme = useTheme();
    const c = theme.colors;
    return (
      <View style={{ gap: theme.space[1] }}>
        <Text style={[textStyle("compact", "medium"), { color: c.textSecondary }]}>
          {label}
        </Text>
        <TextInput
          ref={ref}
          placeholderTextColor={c.textMuted}
          style={[
            textStyle("body"),
            {
              color: c.text,
              backgroundColor: c.surface,
              borderWidth: 1,
              borderColor: error ? c.semantic.danger : c.border,
              borderRadius: theme.radii.control,
              paddingHorizontal: theme.space[3],
              paddingVertical: theme.space[3],
            },
          ]}
          {...rest}
        />
        {error ? (
          <Text
            accessibilityRole="alert"
            style={[textStyle("caption"), { color: c.semantic.danger }]}
          >
            {error}
          </Text>
        ) : null}
      </View>
    );
  },
);

export function FormError({ message }: { message?: string | null }) {
  const theme = useTheme();
  if (!message) return null;
  return (
    <Text
      accessibilityRole="alert"
      style={[
        textStyle("compact"),
        { color: theme.colors.semantic.danger },
      ]}
    >
      {message}
    </Text>
  );
}

export function PrimaryButton({
  label,
  pendingLabel,
  pending,
  onPress,
}: {
  label: string;
  pendingLabel?: string;
  pending?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { accent, accentText } = useAuthAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: pending, busy: pending }}
      disabled={pending}
      onPress={onPress}
      style={{
        backgroundColor: accent,
        borderRadius: theme.radii.control,
        paddingVertical: theme.space[3],
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: theme.space[2],
        opacity: pending ? 0.7 : 1,
      }}
    >
      {pending ? <ActivityIndicator color={accentText} /> : null}
      <Text style={[textStyle("body", "semibold"), { color: accentText }]}>
        {pending ? (pendingLabel ?? label) : label}
      </Text>
    </Pressable>
  );
}

// Inline "label link" row, e.g. "Need an account? Sign up".
export function AuthLink({
  prompt,
  label,
  href,
}: {
  prompt?: string;
  label: string;
  href: string;
}) {
  const theme = useTheme();
  const { accent } = useAuthAccent();
  const c = theme.colors;
  return (
    <Text style={[textStyle("compact"), { color: c.textSecondary }]}>
      {prompt ? `${prompt} ` : ""}
      <Link href={href}>
        <Text style={[textStyle("compact", "semibold"), { color: accent }]}>
          {label}
        </Text>
      </Link>
    </Text>
  );
}
