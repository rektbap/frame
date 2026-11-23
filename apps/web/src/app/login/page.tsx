import { AuthForm } from "@/components/auth/AuthForm";
import { signIn } from "@/lib/auth/actions";
import { LanguageMenuSlot } from "@/components/i18n/LanguageSlots";

export default function LoginPage() {
  return (
    <AuthForm mode="login" action={signIn} localeSlot={<LanguageMenuSlot />} />
  );
}
