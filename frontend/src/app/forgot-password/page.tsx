import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/account/PasswordRecoveryForms";

export const metadata: Metadata = { ...pageMetadata({ title: "Forgot Password", description: "Request a password reset for your WonderBuzz365 account to regain access to your saved stories and continue reading independent news and perspectives.", path: "/forgot-password", noindex: true }), referrer: "no-referrer" };

export default function ForgotPasswordPage() { return <ForgotPasswordForm />; }
