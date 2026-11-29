import { toNextJsHandler } from "better-auth/next-js";
import { accountsEnabled } from "@/lib/accounts";
import { auth, ensureSchema } from "@/lib/auth";

// Every account request (sign up, log in, verify, reset) goes through here.
const handlers = toNextJsHandler(auth);
const off = () => new Response("Not found", { status: 404 });

export async function GET(request: Request) {
  if (!accountsEnabled) return off();
  await ensureSchema();
  return handlers.GET(request);
}

export async function POST(request: Request) {
  if (!accountsEnabled) return off();
  await ensureSchema();
  return handlers.POST(request);
}
