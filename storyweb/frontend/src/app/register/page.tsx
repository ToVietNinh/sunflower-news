import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { RegisterEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = pageMetadata({
  title: "Create Account",
  description: `Create your ${SITE.name} account to save stories and return to them later.`,
  path: "/register",
  noindex: true,
});

export default function RegisterPage() {
  return <RegisterEmailForm />;
}
