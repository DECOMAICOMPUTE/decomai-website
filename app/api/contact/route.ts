import { NextResponse } from "next/server";

const LIMITS = { name: 120, email: 200, company: 160, requirements: 2000 };
const MAX_BODY_BYTES = 16_384;
const WEBHOOK_TIMEOUT_MS = 8_000;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

// Best effort: per server instance. Put a platform rate limit in front if the
// site runs on many instances. See docs/TECH_ARCHITECTURE.md.
const recent = new Map<string, number[]>();

function rateLimited(key: string) {
  const now = Date.now();
  const hits = (recent.get(key) ?? []).filter((time) => now - time < RATE_WINDOW_MS);
  hits.push(now);
  recent.set(key, hits);
  if (recent.size > 5_000) recent.clear();
  return hits.length > RATE_LIMIT;
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function POST(request: Request) {
  // Set this once a destination is chosen. Until then nothing is accepted, so
  // no submission can be lost. See H1 in docs/OPEN_QUESTIONS.md.
  const destination = process.env.CONTACT_WEBHOOK_URL;
  if (!destination) return fail("not_configured", 503);

  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return fail("forbidden", 403);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (rateLimited(ip)) return fail("rate_limited", 429);

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return fail("too_large", 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail("too_large", 413);

  let body: Record<string, unknown> | null;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("invalid", 400);
  }
  if (!body || typeof body !== "object") return fail("invalid", 400);

  // Honeypot: real visitors never see this field.
  if (clean(body.website, 200)) return NextResponse.json({ ok: true });

  const submission = {
    name: clean(body.name, LIMITS.name),
    email: clean(body.email, LIMITS.email),
    company: clean(body.company, LIMITS.company),
    requirements: clean(body.requirements, LIMITS.requirements),
  };

  const valid =
    submission.name &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email) &&
    submission.company &&
    submission.requirements;
  if (!valid) return fail("invalid", 400);

  const delivered = await fetch(destination, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(submission),
    signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
  }).catch(() => null);

  if (!delivered?.ok) return fail("delivery_failed", 502);
  return NextResponse.json({ ok: true });
}
