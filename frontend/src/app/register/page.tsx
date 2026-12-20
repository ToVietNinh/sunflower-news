import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { RegisterEmailForm } from "@/components/account/RegistrationForms";

export const metadata: Metadata = pageMetadata({
  title: "Create Account",
  description: "Create your WonderBuzz365 account to save stories and return to independent reporting on local news, culture, education, innovation, food and travel.",
  path: "/register",
  noindex: true,
});

export default function RegisterPage() {
  return <RegisterEmailForm />;
}
