import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/account/PasswordRecoveryForms";

export const metadata: Metadata = { title: "Forgot Password", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ForgotPasswordPage() { return <ForgotPasswordForm />; }
