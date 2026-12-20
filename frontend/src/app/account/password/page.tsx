import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/account/ChangePasswordForm";

export const metadata: Metadata = pageMetadata({
  title: "Change Password",
  description: "Update the password for your WonderBuzz365 account and manage access to your saved stories and independent reporting from the WonderBuzz365 newsroom.",
  path: "/account/password",
  noindex: true,
});

export default function PasswordPage() {
  return <ChangePasswordForm />;
}
