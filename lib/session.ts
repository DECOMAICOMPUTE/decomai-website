import "server-only";
import { headers } from "next/headers";
import { accountsEnabled } from "@/lib/accounts";
import { auth, ensureSchema } from "@/lib/auth";

/** The signed-in user on the server, or null. */
export async function getSession() {
  if (!accountsEnabled) return null;
  await ensureSchema();
  return auth.api.getSession({ headers: await headers() });
}
