import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = { ...pageMetadata({ title: "Verify Email", description: `Verify your email address to finish setting up your ${SITE.name} account.`, path: "/register/verify", noindex: true }), referrer: "no-referrer" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  return <VerifyEmailForm completed={success === "1"} />;
}
