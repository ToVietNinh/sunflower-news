import { SITE } from "@/lib/site";
import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";

export const metadata: Metadata = pageMetadata({
  title: "Change Password",
  description: `Update the password for your ${SITE.name} account.`,
  path: "/account/password",
  noindex: true,
});

export default function PasswordPage() {
  return <ChangePasswordForm />;
}
