"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { ApiError, clientApiFetch } from "@/lib/http";

const inputClass = "h-11 w-full border border-[#d8d8d8] px-3.5 font-ui text-sm outline-none focus:border-[#504bdc] disabled:opacity-60";
const labelClass = "mb-1.5 block font-ui text-sm font-semibold text-black";
const linkClass = "font-semibold text-[#504bdc] underline underline-offset-4 hover:text-black";

function RegistrationCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-[#fafafa] py-12 lg:py-20">
      <div className="container-editorial max-w-md">
        <div className="border border-hairline bg-white p-6 shadow-xs sm:p-10">
          <h1 className="font-display text-3xl font-black text-black">{title}</h1>
          {children}
        </div>
      </div>
    </div>
  );
}

function SubmitButton({ submitting, children }: { submitting: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 bg-[#504bdc] px-4 py-3 font-ui text-sm font-bold text-white transition-colors hover:bg-black disabled:cursor-wait disabled:opacity-60"
    >
      {submitting && <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />}
      {children}
    </button>
  );
}

function ErrorNotice({ text }: { text: string }) {
  return <p role="alert" className="mt-4 border border-red-200 bg-red-50 p-3 font-ui text-sm text-red-700">{text}</p>;
}

export function RegisterEmailForm() {
  const [email, setEmail] = useState("");
  const [requested, setRequested] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    setError("");
    try {
      await clientApiFetch("/api/v1/auth/register", { method: "POST", body: JSON.stringify({ email: email.trim() }) });
      setRequested(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not request a verification link. Please try again.");
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <RegistrationCard title={requested ? "Check Your Email" : "Create Account"}>
      {requested ? (
        <div className="mt-4 space-y-4 font-ui text-sm text-muted">
          <p role="status">If <strong>{email.trim()}</strong> can be used to create an account, a verification link will arrive shortly. Check your inbox and spam folder.</p>
          <p>The link is valid for 30 minutes. If it does not arrive, wait a minute before requesting another one.</p>
          <button type="button" onClick={() => setRequested(false)} className={linkClass}>Send another link or change email</button>
        </div>
      ) : (
        <>
          <p className="mt-3 font-ui text-sm text-muted">Enter your email. Open the link we send you to choose your name and password.</p>
          {error && <ErrorNotice text={error} />}
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="registration-email" className={labelClass}>Email Address</label>
              <input id="registration-email" name="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} disabled={submitting} className={inputClass} />
            </div>
            <SubmitButton submitting={submitting}>{submitting ? "Sending…" : "Send Verification Link"}</SubmitButton>
          </form>
        </>
      )}
      <p className="mt-6 border-t border-hairline pt-5 font-ui text-sm text-muted">
        Already have an account? <Link href="/login" className={linkClass}>Sign in</Link>
      </p>
    </RegistrationCard>
  );
}

function subscribeToHash(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function readHash() { return window.location.hash; }
function serverHash(): string | null { return null; }

export function VerifyEmailForm({ completed }: { completed: boolean }) {
  const hash = useSyncExternalStore(subscribeToHash, readHash, serverHash);
  const token = new URLSearchParams(hash?.slice(1)).get("token") ?? "";

  if (completed) {
    return (
      <RegistrationCard title="Email Verified">
        <p role="status" className="mt-3 font-ui text-sm text-muted">Your account is ready. Sign in with the password you just created.</p>
        <Link href="/login" className={`mt-5 inline-block font-ui text-sm ${linkClass}`}>Sign in</Link>
      </RegistrationCard>
    );
  }

  return (
    <RegistrationCard title="Finish Creating Your Account">
      {hash === null ? <p role="status" className="mt-3 font-ui text-sm text-muted">Loading verification link…</p> :
        <CompleteRegistrationForm key={token} token={token} />}
    </RegistrationCard>
  );
}

function CompleteRegistrationForm({ token }: { token: string }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setError("");
    if (!name || [...password].length < 8 || new TextEncoder().encode(password).length > 72) {
      setError("Enter your name and a password of at least 8 characters (up to 72 bytes).");
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      await clientApiFetch("/api/v1/auth/verify-email", { method: "POST", body: JSON.stringify({ token, name, password }) });
      router.replace("/register/verify?success=1");
    } catch (err) {
      if (err instanceof ApiError && err.code === "INVALID_VERIFICATION_LINK") setInvalid(true);
      setError(err instanceof ApiError ? err.message : "Could not verify your email. Please try again.");
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  if (invalid || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return (
      <>
        <ErrorNotice text={error || "Open the verification link in your email to continue."} />
        <Link href="/register" className={`mt-5 inline-block font-ui text-sm ${linkClass}`}>Request a new link</Link>
      </>
    );
  }

  return (
    <>
      <p className="mt-3 font-ui text-sm text-muted">Choose a name and a password of at least 8 characters.</p>
      {error && <ErrorNotice text={error} />}
      <form onSubmit={submit} className="mt-6">
        <fieldset disabled={submitting} className="space-y-4">
          <div>
            <label htmlFor="registration-name" className={labelClass}>Full Name</label>
            <input id="registration-name" name="name" autoComplete="name" required maxLength={150} className={inputClass} />
          </div>
          <div>
            <label htmlFor="registration-password" className={labelClass}>Password</label>
            <input id="registration-password" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} className={inputClass} />
          </div>
          <SubmitButton submitting={submitting}>{submitting ? "Creating Account…" : "Verify Email and Create Account"}</SubmitButton>
        </fieldset>
      </form>
    </>
  );
}
