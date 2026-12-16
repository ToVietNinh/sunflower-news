import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = {
  title: "Verify Email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  return <VerifyEmailForm completed={success === "1"} />;
}
