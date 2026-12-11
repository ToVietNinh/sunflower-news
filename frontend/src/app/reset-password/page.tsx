import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/account/PasswordRecoveryForms";

export const metadata: Metadata = { title: "Reset Password", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  return <ResetPasswordForm completed={success === "1"} />;
}
