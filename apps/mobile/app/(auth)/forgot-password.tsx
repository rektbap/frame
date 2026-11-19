import { useState } from "react";
import { Text, View } from "react-native";
import { emailSchema } from "@frame/core/schema/auth";

import { fieldErrors, sendPasswordReset } from "@/auth/actions";
import {
  AuthLink,
  AuthScaffold,
  FormError,
  PrimaryButton,
  TextField,
  useAuthAccent,
} from "@/auth/components";
import { useTheme } from "@/theme/ThemeProvider";
import { textStyle } from "@/theme/theme";

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const { accent } = useAuthAccent();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit() {
    setFormError(null);
    const parsed = emailSchema.safeParse({ email: email.trim() });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);
    const { error } = await sendPasswordReset(parsed.data.email);
    setPending(false);
    if (error) {
      setFormError(error);
      return;
    }
    // A non-existent email does not error (Supabase avoids leaking which
    // addresses are registered), so we always show the same confirmation.
    setSent(true);
  }

  if (sent) {
    return (
      <AuthScaffold
        title="Check your inbox"
        footer={<AuthLink label="Back to log in" href="/login" />}
      >
        <View style={{ gap: theme.space[2] }}>
          <Text style={[textStyle("body"), { color: theme.colors.textSecondary }]}>
            If an account exists for that email, we&apos;ve sent a link to reset
            your password. Check your inbox — and your spam folder.
          </Text>
          <Text style={[textStyle("compact"), { color: accent }]}>
            The reset link currently opens on the MatReplay web app.
          </Text>
        </View>
      </AuthScaffold>
    );
  }

  return (
    <AuthScaffold
      title="Reset your password"
      subtitle="Enter your email and we'll send you a link to set a new password."
      footer={<AuthLink prompt="Remembered it?" label="Log in" href="/login" />}
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <FormError message={formError} />
      <PrimaryButton
        label="Send reset link"
        pendingLabel="Sending…"
        pending={pending}
        onPress={onSubmit}
      />
    </AuthScaffold>
  );
}
