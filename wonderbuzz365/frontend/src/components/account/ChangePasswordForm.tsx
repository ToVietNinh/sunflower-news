"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError } from "@/lib/http";

export function ChangePasswordForm() {
  const { user, loading, isStaff, passwordChanged, changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (newPassword !== confirmation) {
      setError("New passwords do not match.");
      return;
    }
    if ([...newPassword].length < 8) {
      setError("Use at least 8 characters for your new password.");
      return;
    }
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError("Your new password is too long. Please use a shorter password.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Choose a different password from your current password.");
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmation("");
      setShowPasswords(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update your password. Please try again.");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  const inputClass = "h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]";

  return (
    <div className="bg-[#fafafa] py-12 lg:py-20">
      <div className="container-editorial">
        <div className="mx-auto max-w-lg border border-hairline bg-white p-6 shadow-xs sm:p-10">
          <LockKeyhole aria-hidden="true" className="mb-4 h-6 w-6 text-[#504bdc]" />
          <p className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">Account Security</p>
          <h1 className="mt-2 font-display text-2xl font-black sm:text-3xl">Change Password</h1>

          {passwordChanged ? (
            <div className="mt-6">
              <div role="status" className="flex items-start gap-3 border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
                <p>Password updated. You have been signed out on all devices. Sign in with your new password.</p>
              </div>
              <Link href="/login" className="mt-6 block bg-[#504bdc] px-4 py-3 text-center font-ui text-sm font-bold text-white hover:bg-black">
                Sign In
              </Link>
            </div>
          ) : loading ? (
            <p role="status" className="mt-6 font-ui text-sm text-muted">Checking your account…</p>
          ) : !user ? (
            <div className="mt-6 font-ui text-sm">
              <p className="text-muted">Sign in to change your password.</p>
              <Link href="/login" className="mt-4 inline-block font-bold text-[#504bdc] underline underline-offset-4">Sign In</Link>
            </div>
          ) : (
            <>
              <p className="mt-3 break-words font-ui text-sm text-muted">Update the password for {user.email}.</p>
              <p id="password-help" className="mt-2 font-ui text-sm text-muted">
                Use at least 8 characters. You will need to sign in again on all devices after changing your password.
              </p>
              {error && (
                <div id="password-error" role="alert" className="mt-5 flex items-start gap-2.5 border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}
              <form onSubmit={handleSubmit} aria-describedby={error ? "password-help password-error" : "password-help"} className="mt-6">
                <input type="text" name="username" autoComplete="username" value={user.email} readOnly hidden />
                <fieldset disabled={submitting} className="space-y-4 disabled:opacity-70">
                  <div>
                    <label htmlFor="current-password" className="mb-1.5 block font-ui text-sm font-semibold">Current Password</label>
                    <input id="current-password" name="current-password" type={showPasswords ? "text" : "password"} autoComplete="current-password" required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="new-password" className="mb-1.5 block font-ui text-sm font-semibold">New Password</label>
                    <input id="new-password" name="new-password" type={showPasswords ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="confirm-password" className="mb-1.5 block font-ui text-sm font-semibold">Confirm New Password</label>
                    <input id="confirm-password" name="confirm-password" type={showPasswords ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={inputClass} />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 font-ui text-sm text-muted">
                    <input type="checkbox" checked={showPasswords} onChange={(event) => setShowPasswords(event.target.checked)} className="accent-[#504bdc]" />
                    Show passwords
                  </label>
                  <button type="submit" className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#504bdc] font-ui text-sm font-bold text-white transition-colors hover:bg-black disabled:cursor-wait" disabled={submitting}>
                    {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />}
                    {submitting ? "Updating Password…" : "Update Password"}
                  </button>
                </fieldset>
              </form>
              <Link href={isStaff ? "/admin" : "/"} className="mt-6 block text-center font-ui text-sm font-semibold text-muted hover:text-black">
                {isStaff ? "Back to Dashboard" : "Back to Home"}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
