import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { RegisterEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = pageMetadata({
  title: "Create Account",
  description: "Create your WonderBuzz365 account to save stories about everyday life and return to articles about animals, finance and technology.",
  path: "/register",
  noindex: true,
});

export default function RegisterPage() {
  return <RegisterEmailForm />;
}
