import type { Metadata } from "next";
import { RegisterEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = {
  title: "Create Account",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return <RegisterEmailForm />;
}
