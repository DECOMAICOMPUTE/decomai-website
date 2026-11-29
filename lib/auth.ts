import "server-only";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { Pool } from "pg";
import { randomBytes } from "node:crypto";
import { accountsEnabled, approvalRequired, cleanProfile } from "@/lib/accounts";
import { sendMail } from "@/lib/mail";
import { site } from "@/lib/site";

// Accounts (DEC-041), with Better Auth running inside this app. The data stays
// in our own database: Postgres in production (DATABASE_URL), a local SQLite
// file otherwise. Passwords are hashed with scrypt; sessions are httpOnly cookies.

// While accounts are off, nothing is written to disk and no secret is needed:
// an in-memory database and a throwaway secret keep this module loadable on
// read-only hosting, and every account route answers 404 anyway.
function database() {
  if (!accountsEnabled) return new DatabaseSync(":memory:");
  if (process.env.DATABASE_URL) return new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  const dir = join(process.cwd(), ".data");
  mkdirSync(dir, { recursive: true });
  return new DatabaseSync(join(dir, "accounts.sqlite"));
}

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

const options = {
  appName: site.name,
  baseURL,
  secret: accountsEnabled ? process.env.BETTER_AUTH_SECRET : randomBytes(32).toString("hex"),
  trustedOrigins: [baseURL, ...(process.env.AUTH_TRUSTED_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean)],
  database: database(),
  telemetry: { enabled: false },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 30,
    sendResetPassword: async ({ user, url }: { user: { email: string; name: string }; url: string }) => {
      await sendMail({
        to: user.email,
        subject: "Reset your DECOM AI password",
        text: `Hi ${user.name},\n\nSomeone asked to reset the password for your DECOM AI account. If it was you, open this link within 30 minutes:\n\n${url}\n\nIf it was not you, ignore this email. Your password stays the same.\n\nDECOM AI`,
        link: url,
      });
    },
    // Someone tried to sign up with an address that already has an account.
    // Tell the owner instead of revealing it to whoever typed it.
    onExistingUserSignUp: async ({ user }: { user: { email: string; name: string } }) => {
      await sendMail({
        to: user.email,
        subject: "You already have a DECOM AI account",
        text: `Hi ${user.name},\n\nSomeone tried to create a DECOM AI account with this email address, which already has one. To get in, log in at ${baseURL}/login or reset your password from there.\n\nIf this was not you, you can ignore this email.\n\nDECOM AI`,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }: { user: { email: string; name: string }; url: string }) => {
      await sendMail({
        to: user.email,
        subject: "Confirm your email for DECOM AI",
        text: `Hi ${user.name},\n\nConfirm this email address to finish creating your DECOM AI account:\n\n${url}\n\nThe link works for 24 hours. If you did not sign up, ignore this email.\n\nDECOM AI`,
        link: url,
      });
    },
  },

  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: "select_account" } }
      : {},

  user: {
    additionalFields: {
      company: { type: "string", required: false, input: true },
      phone: { type: "string", required: false, input: true },
      gstin: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      purpose: { type: "string", required: false, input: true },
      // Set by the server only.
      status: { type: "string", required: false, defaultValue: "pending", input: false },
      role: { type: "string", required: false, defaultValue: "customer", input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    // Shared across server instances in production; in memory locally.
    storage: process.env.DATABASE_URL ? "database" : "memory",
    customRules: {
      // Reading your own session (the header's "Account" link) is not limited.
      "/get-session": false,
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 600, max: 5 },
      "/request-password-reset": { window: 600, max: 3 },
      "/send-verification-email": { window: 600, max: 3 },
    },
  },

  advanced: {
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user: Record<string, unknown>) => {
          const cleaned = cleanProfile(user);
          if ("error" in cleaned) throw new APIError("BAD_REQUEST", { message: cleaned.error });
          const admin = adminEmails.includes(String(user.email).toLowerCase());
          const data = {
            ...user,
            ...cleaned.data,
            // Admins, and everyone while approval is off, start active.
            status: admin || !approvalRequired ? "approved" : "pending",
            ...(admin ? { role: "admin" } : {}),
          };
          return { data: data as typeof data & { email: string; name: string } };
        },
        after: async (user: Record<string, unknown>) => {
          if (!process.env.TEAM_EMAIL) return;
          await sendMail({
            to: process.env.TEAM_EMAIL,
            subject: `New DECOM AI sign-up: ${user.company || user.email}`,
            text: `${approvalRequired ? "New account waiting for review." : "New account."}\n\nName: ${user.name}\nEmail: ${user.email}\nCompany: ${user.company || "(not given yet)"}\n\nSee all accounts at ${baseURL}/admin`,
          }).catch(() => {});
        },
      },
      update: {
        before: async (user: Record<string, unknown>) => {
          const cleaned = cleanProfile(user);
          if ("error" in cleaned) throw new APIError("BAD_REQUEST", { message: cleaned.error });
          return { data: { ...user, ...cleaned.data } };
        },
      },
    },
  },

  plugins: [nextCookies()],
} satisfies BetterAuthOptions;

export const auth = betterAuth(options);

// Creates or updates the tables on first use. Safe to run more than once: it
// only adds what is missing and refuses unsafe changes.
const state = globalThis as typeof globalThis & { __decomAuthSchema?: Promise<void> };
export function ensureSchema() {
  state.__decomAuthSchema ??= getMigrations(options).then(({ runMigrations }) => runMigrations());
  return state.__decomAuthSchema.catch((error) => {
    state.__decomAuthSchema = undefined;
    throw error;
  });
}

export type SessionUser = typeof auth.$Infer.Session.user;
