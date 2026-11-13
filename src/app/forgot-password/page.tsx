import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const notice =
    error === "link"
      ? "That reset link is invalid or has expired. Request a new one below."
      : null;

  return <ForgotPasswordForm notice={notice} />;
}
