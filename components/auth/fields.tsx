"use client";

import { useId, useState } from "react";

// Form pieces shared by the account pages. Labels always visible, errors tied
// to their field with aria-describedby, 44px+ targets.

export function Field({
  label,
  hint,
  error,
  className = "",
  ...input
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`grid gap-2 ${className}`}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input id={id} aria-describedby={describedBy} aria-invalid={error ? true : undefined} className="field" {...input} />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-(--muted)">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordField({
  label = "Password",
  hint,
  error,
  autoComplete,
  name = "password",
}: {
  label?: string;
  hint?: string;
  error?: string;
  autoComplete: "current-password" | "new-password";
  name?: string;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-controls={id}
          aria-pressed={shown}
          className="label -my-2 py-2 text-(--muted) hover:text-(--fg)"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      <input
        id={id}
        name={name}
        type={shown ? "text" : "password"}
        required
        minLength={autoComplete === "new-password" ? 10 : undefined}
        maxLength={128}
        autoComplete={autoComplete}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className="field"
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-(--muted)">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-semibold text-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  return (
    <p role="alert" className={message ? "rounded-sm border border-error px-4 py-3 text-sm font-semibold text-error" : "sr-only"}>
      {message ?? ""}
    </p>
  );
}

export function Divider({ children }: { children: React.ReactNode }) {
  return (
    <p className="label my-7 flex items-center gap-4 text-(--muted) before:h-px before:flex-1 before:bg-(--line) after:h-px after:flex-1 after:bg-(--line)">
      {children}
    </p>
  );
}

export function GoogleButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-secondary w-full">
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
        <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z" />
        <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
      </svg>
      {label}
    </button>
  );
}
