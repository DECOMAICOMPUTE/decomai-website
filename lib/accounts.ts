// Account settings and validation (DEC-041). Safe to import anywhere: no
// database or secrets here.
//
// Accounts are off unless BETTER_AUTH_SECRET is set. On Vercel they also need
// DATABASE_URL (Postgres); elsewhere they fall back to a local SQLite file.

export const accountsEnabled =
  Boolean(process.env.BETTER_AUTH_SECRET) && (Boolean(process.env.DATABASE_URL) || !process.env.VERCEL);

// Approval before access is off for now (DEC-042): accounts are active once the
// email is confirmed. ACCOUNT_APPROVAL=required brings back review by the team.
export const approvalRequired = process.env.ACCOUNT_APPROVAL === "required";

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/** Only same-site paths, so a crafted ?next= cannot send people elsewhere. */
export const safeNext = (next: string | null | undefined) =>
  next && /^\/(?![/\\])/.test(next) ? next : "/account";

export type AccountStatus = "pending" | "approved" | "declined";

export const purposes = [
  { id: "inference", label: "Serving models (inference)" },
  { id: "fine-tuning", label: "Fine-tuning" },
  { id: "training", label: "Training" },
  { id: "research", label: "Research" },
  { id: "other", label: "Something else" },
] as const;

export const statusText: Record<AccountStatus, { label: string; body: string }> = {
  pending: {
    label: "In review",
    body: "Our team reviews every new account during early access. We will email you when it is approved, usually after a short call with an engineer.",
  },
  approved: {
    label: "Active",
    body: "Your account is ready. Talk to an engineer to size and request your first machine.",
  },
  declined: {
    label: "Not approved",
    body: "We could not approve this account yet. If you think this is a mistake, contact us.",
  },
};

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PHONE = /^\+?[0-9][0-9 ()-]{6,18}[0-9]$/;

/** Cleans profile fields; returns an error message for the first bad one. */
export function cleanProfile(input: Record<string, unknown>) {
  const out: Record<string, string> = {};
  const text = (key: string, max: number) => {
    const value = input[key];
    if (value === undefined || value === null) return;
    out[key] = String(value).trim().replace(/\s+/g, " ").slice(0, max);
  };
  text("name", 100);
  text("company", 120);
  text("phone", 24);
  text("address", 300);
  text("purpose", 40);
  if (input.gstin !== undefined && input.gstin !== null) out.gstin = String(input.gstin).trim().toUpperCase();

  if (out.phone && !PHONE.test(out.phone)) return { error: "Enter a phone number with its country code, like +91 98765 43210." };
  if (out.gstin && !GSTIN.test(out.gstin)) return { error: "That GSTIN does not look right. It has 15 characters, like 22AAAAA0000A1Z5." };
  if (out.purpose && !purposes.some((purpose) => purpose.id === out.purpose)) return { error: "Choose what you will use the GPUs for." };
  return { data: out };
}

/** What an account shows, whichever mode: without approval, only "declined" differs from active. */
export function effectiveStatus(stored: unknown): AccountStatus {
  if (stored === "declined") return "declined";
  if (!approvalRequired) return "approved";
  return stored === "approved" ? "approved" : "pending";
}

/** The fields the company must hold before it provides a machine (CERT-In, 2022). */
export function missingForReview(user: Record<string, unknown>) {
  const required: [string, string][] = [
    ["company", "company"],
    ["phone", "phone number"],
    ["address", "billing address"],
    ["purpose", "what you will use the GPUs for"],
  ];
  return required.filter(([key]) => !user[key]).map(([, label]) => label);
}
