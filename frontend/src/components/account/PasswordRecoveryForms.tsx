"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { ApiError, clientApiFetch } from "@/lib/http";

function RecoveryCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-[#fafafa] py-12 lg:py-20">
      <div className="container-editorial">
        <div className="mx-auto max-w-lg border border-hairline bg-white p-6 shadow-xs sm:p-10">
          <LockKeyhole aria-hidden="true" className="mb-4 h-6 w-6 text-[#504bdc]" />
          <p className="font-ui text-xs font-bold uppercase tracking-widest text-[#504bdc]">Account Recovery</p>
          <h1 className="mt-2 font-display text-2xl font-black sm:text-3xl">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

function ErrorNotice({ children }: { children: ReactNode }) {
  return <div role="alert" className="mt-5 flex items-start gap-2.5 border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"><AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" /><p>{children}</p></div>;
}

const inputClass = "h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc]";
const buttonClass = "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#504bdc] px-4 py-3 font-ui text-sm font-bold text-white transition-colors hover:bg-black disabled:cursor-wait disabled:opacity-60";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      await clientApiFetch("/api/v1/auth/forgot-password", { method: "POST", body: JSON.stringify({ email: email.trim() }) });
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not request a reset link. Please try again.");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <RecoveryCard title="Forgot Password?">
      {sent ? (
        <div className="mt-6">
          <div role="status" className="flex items-start gap-3 border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <Mail aria-hidden="true" className="h-5 w-5 shrink-0" />
            <p>If an active account matches that email, you will receive a password reset link shortly. Check your inbox and spam folder.</p>
          </div>
          <p className="mt-4 font-ui text-sm text-muted">The link is valid for 30 minutes. If it does not arrive, wait a minute before trying again.</p>
          <button type="button" onClick={() => setSent(false)} className="mt-5 font-ui text-sm font-semibold text-[#504bdc] underline underline-offset-4">Try again or use another email</button>
        </div>
      ) : (
        <>
          <p className="mt-3 font-ui text-sm text-muted">Enter your account email and we will send you a link to choose a new password.</p>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <form onSubmit={submit} className="mt-6">
            <label htmlFor="recovery-email" className="mb-1.5 block font-ui text-sm font-semibold">Email Address</label>
            <input id="recovery-email" name="email" type="email" autoComplete="email" required maxLength={254} disabled={submitting} value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
            <button type="submit" disabled={submitting} className={`mt-5 ${buttonClass}`}>
              {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />}
              {submitting ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        </>
      )}
      <Link href="/login" className="mt-6 block text-center font-ui text-sm font-semibold text-muted hover:text-black">Back to Sign In</Link>
    </RecoveryCard>
  );
}

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}
function readHash() { return window.location.hash; }
function serverHash(): string | null { return null; }

export function ResetPasswordForm({ completed }: { completed: boolean }) {
  const hash = useSyncExternalStore(subscribeToHash, readHash, serverHash);
  const token = new URLSearchParams(hash?.slice(1)).get("token") ?? "";
  return <ResetPasswordFields key={token} hash={hash} token={token} completed={completed} />;
}

function ResetPasswordFields({ hash, token, completed }: { hash: string | null; token: string; completed: boolean }) {
  const router = useRouter();
  const { resetPassword } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setError("");
    if (password !== confirmation) { setError("New passwords do not match."); return; }
    if ([...password].length < 8) { setError("Use at least 8 characters for your new password."); return; }
    if (new TextEncoder().encode(password).length > 72) { setError("Your password is too long. Please use a shorter password."); return; }
    inFlight.current = true;
    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setPassword("");
      setConfirmation("");
      router.replace("/reset-password?success=1");
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_RESET_LINK") setInvalid(true);
      setError(err instanceof ApiError ? err.message : "Could not reset your password. Please try again.");
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <RecoveryCard title="Reset Password">
      {completed ? (
        <div className="mt-6">
          <div role="status" className="flex items-start gap-3 border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
            <p>Your password has been reset. Sign in with your new password. Previous sessions have been signed out.</p>
          </div>
          <Link href="/login" className={`mt-6 ${buttonClass}`}>Sign In</Link>
        </div>
      ) : hash === null ? <p role="status" className="mt-6 text-sm text-muted">Loading reset link…</p>
        : !/^[A-Za-z0-9_-]{43}$/.test(token) || invalid ? (
          <div className="mt-6">
            <ErrorNotice>{error || "This reset link is invalid. Request a new link to continue."}</ErrorNotice>
            <Link href="/forgot-password" className={`mt-6 ${buttonClass}`}>Request a New Link</Link>
          </div>
        ) : (
          <>
            <p id="reset-help" className="mt-3 font-ui text-sm text-muted">Choose a new password of at least 8 characters.</p>
            {error && <ErrorNotice>{error}</ErrorNotice>}
            <form onSubmit={submit} aria-describedby="reset-help" className="mt-6">
              <fieldset disabled={submitting} className="space-y-4">
                <div>
                  <label htmlFor="reset-password" className="mb-1.5 block font-ui text-sm font-semibold">New Password</label>
                  <input id="reset-password" name="new-password" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="reset-confirmation" className="mb-1.5 block font-ui text-sm font-semibold">Confirm New Password</label>
                  <input id="reset-confirmation" name="confirm-password" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={8} maxLength={72} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={inputClass} />
                </div>
                <label className="flex cursor-pointer items-center gap-2 font-ui text-sm text-muted">
                  <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="accent-[#504bdc]" />Show passwords
                </label>
                <button type="submit" disabled={submitting} className={buttonClass}>
                  {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />}
                  {submitting ? "Resetting Password…" : "Reset Password"}
                </button>
              </fieldset>
            </form>
            <Link href="/forgot-password" className="mt-6 block text-center font-ui text-sm font-semibold text-muted hover:text-black">Need a new reset link?</Link>
          </>
        )}
    </RecoveryCard>
  );
}
