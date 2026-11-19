import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { credentialsSchema } from "@frame/core/schema/auth";

import { fieldErrors, signUpWithEmail } from "@/auth/actions";
import {
  AuthLink,
  AuthScaffold,
  FormError,
  PrimaryButton,
  TextField,
} from "@/auth/components";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  async function onSubmit() {
    setFormError(null);
    const parsed = credentialsSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setPending(true);
    const { error } = await signUpWithEmail(parsed.data.email, parsed.data.password);
    setPending(false);
    // With email confirmation disabled, a successful sign-up yields a session
    // immediately; the guard then redirects into the app.
    if (error) setFormError(error);
  }

  return (
    <AuthScaffold
      title="Create your account"
      subtitle="Upload your rolls. Find your leaks."
      footer={
        <AuthLink prompt="Already have an account?" label="Log in" href="/login" />
      }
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
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <FormError message={formError} />
      <PrimaryButton
        label="Create account"
        pendingLabel="Creating account…"
        pending={pending}
        onPress={onSubmit}
      />
    </AuthScaffold>
  );
}
