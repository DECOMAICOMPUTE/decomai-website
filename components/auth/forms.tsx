"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Divider, Field, FormError, GoogleButton, PasswordField } from "@/components/auth/fields";
import { purposes } from "@/lib/accounts";
import { authClient, authMessage } from "@/lib/auth-client";

// The account forms (DEC-041). Each one disables its button while it works,
// announces errors, and keeps what the person typed.

const value = (form: HTMLFormElement, name: string) => String(new FormData(form).get(name) ?? "").trim();

function Submit({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={busy} aria-busy={busy} className="btn btn-primary w-full">
      {busy ? "Please wait…" : children}
      <span aria-hidden="true" className="btn-bay" />
    </button>
  );
}

function google(callbackURL: string) {
  return () => authClient.signIn.social({ provider: "google", callbackURL, newUserCallbackURL: "/account?welcome=1" });
}

export function SignUpForm({ google: withGoogle }: { google: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    const email = value(form, "email").toLowerCase();
    const { error } = await authClient.signUp.email({
      name: value(form, "name"),
      email,
      password: String(new FormData(form).get("password") ?? ""),
      company: value(form, "company"),
      callbackURL: "/account?welcome=1",
    });
    if (error) {
      setError(authMessage(error));
      setBusy(false);
      return;
    }
    router.push(`/verify-email?email=${encodeURIComponent(email)}`);
  }

  return (
    <>
      {withGoogle && (
        <>
          <GoogleButton label="Sign up with Google" onClick={google("/account")} />
          <Divider>or with email</Divider>
        </>
      )}
      <form onSubmit={onSubmit} className="grid gap-5" noValidate={false}>
        <FormError message={error} />
        <Field label="Full name" name="name" required maxLength={100} autoComplete="name" />
        <Field
          label="Work email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          inputMode="email"
          hint="We send a link to confirm it."
        />
        <Field label="Company" name="company" required maxLength={120} autoComplete="organization" />
        <PasswordField autoComplete="new-password" hint="At least 10 characters. A short sentence works well." />
        <Submit busy={busy}>Create account</Submit>
      </form>
    </>
  );
}

export function LoginForm({ google: withGoogle, next, notice }: { google: boolean; next: string; notice?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    setUnverified(null);
    const email = value(form, "email").toLowerCase();
    const { error } = await authClient.signIn.email({
      email,
      password: String(new FormData(form).get("password") ?? ""),
      callbackURL: next,
    });
    if (error) {
      setError(authMessage(error));
      if (error.code === "EMAIL_NOT_VERIFIED") setUnverified(email);
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <>
      {notice && <p className="mb-6 rounded-sm border border-(--line-strong) px-4 py-3 text-sm">{notice}</p>}
      {withGoogle && (
        <>
          <GoogleButton label="Continue with Google" onClick={google(next)} />
          <Divider>or with email</Divider>
        </>
      )}
      <form onSubmit={onSubmit} className="grid gap-5">
        <FormError message={error} />
        {unverified && (
          <p className="-mt-2 text-sm">
            <Link href={`/verify-email?email=${encodeURIComponent(unverified)}`} className="text-link">
              Open the email check page
            </Link>
          </p>
        )}
        <Field label="Email" name="email" type="email" required autoComplete="email" inputMode="email" />
        <PasswordField autoComplete="current-password" />
        <p className="-mt-2 text-sm">
          <Link href="/forgot-password" className="text-link">
            Forgot your password?
          </Link>
        </p>
        <Submit busy={busy}>Log in</Submit>
      </form>
    </>
  );
}

export function ResendVerification({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  async function resend() {
    setState("busy");
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/account?welcome=1" });
    if (error) {
      setError(authMessage(error));
      setState("error");
      return;
    }
    setState("sent");
  }
  return (
    <div className="grid gap-3">
      <button type="button" onClick={resend} disabled={state === "busy" || !email} className="btn btn-secondary w-full">
        {state === "busy" ? "Sending…" : "Send the link again"}
      </button>
      <p role="status" className="text-sm text-(--muted)">
        {state === "sent" ? "Sent. It can take a minute to arrive; check spam too." : state === "error" ? error : ""}
      </p>
    </div>
  );
}

export function ForgotForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const email = value(event.currentTarget, "email").toLowerCase();
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    if (error) {
      setError(authMessage(error));
      setBusy(false);
      return;
    }
    router.push(`/forgot-password?sent=${encodeURIComponent(email)}`);
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <FormError message={error} />
      <Field label="Email" name="email" type="email" required autoComplete="email" inputMode="email" />
      <Submit busy={busy}>Send reset link</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password !== String(data.get("confirm") ?? "")) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token });
    if (error) {
      setError(authMessage(error));
      setBusy(false);
      return;
    }
    router.push("/login?reset=1");
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <FormError message={error} />
      <PasswordField label="New password" autoComplete="new-password" hint="At least 10 characters." />
      <PasswordField label="Type it again" name="confirm" autoComplete="new-password" />
      <Submit busy={busy}>Save new password</Submit>
    </form>
  );
}

type Profile = { name: string; company: string; phone: string; address: string; gstin: string; purpose: string };

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    setSaved(false);
    const { error } = await authClient.updateUser({
      name: value(form, "name"),
      company: value(form, "company"),
      phone: value(form, "phone"),
      address: value(form, "address"),
      gstin: value(form, "gstin"),
      purpose: value(form, "purpose"),
    });
    setBusy(false);
    if (error) {
      setError(authMessage(error));
      return;
    }
    setSaved(true);
    router.refresh();
  }
  return (
    <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <FormError message={error} />
      </div>
      <Field label="Full name" name="name" required maxLength={100} autoComplete="name" defaultValue={profile.name} />
      <Field label="Company" name="company" required maxLength={120} autoComplete="organization" defaultValue={profile.company} />
      <Field
        label="Phone"
        name="phone"
        type="tel"
        required
        maxLength={24}
        autoComplete="tel"
        defaultValue={profile.phone || "+91 "}
        hint="With country code."
      />
      <Field
        label="GSTIN (optional)"
        name="gstin"
        maxLength={15}
        defaultValue={profile.gstin}
        autoCapitalize="characters"
        hint="For GST invoices."
      />
      <Field
        label="Billing address"
        name="address"
        required
        maxLength={300}
        autoComplete="street-address"
        defaultValue={profile.address}
        className="sm:col-span-2"
      />
      <div className="grid gap-2 sm:col-span-2">
        <label htmlFor="purpose" className="text-sm font-semibold">
          What will you use the GPUs for?
        </label>
        <select id="purpose" name="purpose" required defaultValue={profile.purpose} className="field">
          <option value="" disabled>
            Choose one
          </option>
          {purposes.map((purpose) => (
            <option key={purpose.id} value={purpose.id}>
              {purpose.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn btn-secondary">
          {busy ? "Saving…" : "Save details"}
        </button>
        <p role="status" className="text-sm text-(--muted)">
          {saved ? "Saved." : ""}
        </p>
      </div>
    </form>
  );
}

export function ChangePasswordForm() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setMessage(null);
    const { error } = await authClient.changePassword({
      currentPassword: String(data.get("current") ?? ""),
      newPassword: String(data.get("password") ?? ""),
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (error) {
      setMessage({ ok: false, text: authMessage(error) ?? "" });
      return;
    }
    form.reset();
    setMessage({ ok: true, text: "Password changed. Other devices were logged out." });
  }
  return (
    <form onSubmit={onSubmit} className="grid max-w-md gap-5">
      <PasswordField label="Current password" name="current" autoComplete="current-password" />
      <PasswordField label="New password" autoComplete="new-password" hint="At least 10 characters." />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="btn btn-secondary">
          {busy ? "Saving…" : "Change password"}
        </button>
        <p role="status" className={`text-sm ${message && !message.ok ? "font-semibold text-error" : "text-(--muted)"}`}>
          {message?.text ?? ""}
        </p>
      </div>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
      className="btn btn-secondary"
    >
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
