import { AuthForm } from "@/components/auth/AuthForm";
import { signUp } from "@/lib/auth/actions";
import { LanguageMenuSlot } from "@/components/i18n/LanguageSlots";

export default function SignupPage() {
  return (
    <AuthForm mode="signup" action={signUp} localeSlot={<LanguageMenuSlot />} />
  );
}
