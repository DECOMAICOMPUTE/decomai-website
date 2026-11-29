"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "@/lib/auth";

// The browser side of accounts: calls /api/auth on this site only.
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
});

/** Turns an auth error into a sentence a person can act on. */
export function authMessage(error: { code?: string; message?: string; status?: number } | null | undefined) {
  if (!error) return null;
  const byCode: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "That email and password do not match an account.",
    EMAIL_NOT_VERIFIED: "Confirm your email first. We have sent you a new link.",
    USER_ALREADY_EXISTS: "An account with this email already exists. Log in instead.",
    PASSWORD_TOO_SHORT: "Use at least 10 characters for your password.",
    PASSWORD_TOO_LONG: "Use at most 128 characters for your password.",
    INVALID_TOKEN: "This link has expired or was already used. Ask for a new one.",
  };
  if (error.code && byCode[error.code]) return byCode[error.code];
  if (error.status === 429) return "Too many attempts. Wait a few minutes, then try again.";
  return error.message || "Something went wrong. Try again in a moment.";
}
