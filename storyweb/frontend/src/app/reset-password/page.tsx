import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/account/PasswordRecoveryForms";

export const metadata: Metadata = { ...pageMetadata({ title: "Reset Password", description: `Set a new password for your ${SITE.name} account.`, path: "/reset-password", noindex: true }), referrer: "no-referrer" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  return <ResetPasswordForm completed={success === "1"} />;
}
