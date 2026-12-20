import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { VerifyEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = { ...pageMetadata({ title: "Verify Email", description: "Verify your email address to finish setting up your WonderBuzz365 account and start saving stories from our independent newsroom to your reading list.", path: "/register/verify", noindex: true }), referrer: "no-referrer" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ success?: string }> }) {
  const { success } = await searchParams;
  return <VerifyEmailForm completed={success === "1"} />;
}
