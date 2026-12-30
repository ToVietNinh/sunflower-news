import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/account/PasswordRecoveryForms";

export const metadata: Metadata = { ...pageMetadata({ title: "Forgot Password", description: `Request a password reset for your ${SITE.name} account.`, path: "/forgot-password", noindex: true }), referrer: "no-referrer" };

export default function ForgotPasswordPage() { return <ForgotPasswordForm />; }
