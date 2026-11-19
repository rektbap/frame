import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { credentialsSchema } from "@frame/core/schema/auth";

import { fieldErrors, signInWithEmail } from "@/auth/actions";
import {
  AuthLink,
  AuthScaffold,
  FormError,
  PrimaryButton,
  TextField,
} from "@/auth/components";

export default function LoginScreen() {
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
    const { error } = await signInWithEmail(parsed.data.email, parsed.data.password);
    setPending(false);
    // On success, onAuthStateChange updates the session and the route guard
    // redirects into the app — nothing to do here.
    if (error) setFormError(error);
  }

  return (
    <AuthScaffold
      title="Log in"
      subtitle="See the moments that matter in your rolls."
      footer={
        <>
          <AuthLink prompt="Need an account?" label="Sign up" href="/signup" />
          <AuthLink label="Forgot your password?" href="/forgot-password" />
        </>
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
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={onSubmit}
      />
      <FormError message={formError} />
      <PrimaryButton
        label="Log in"
        pendingLabel="Logging in…"
        pending={pending}
        onPress={onSubmit}
      />
    </AuthScaffold>
  );
}
