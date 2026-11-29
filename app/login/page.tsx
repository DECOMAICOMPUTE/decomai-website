import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/forms";
import { accountsEnabled, googleEnabled, safeNext } from "@/lib/accounts";
import { getSession } from "@/lib/session";

export const metadata = { title: "Log in", robots: { index: false, follow: false } };

const notices: Record<string, string> = {
  reset: "Password changed. Log in with your new password.",
  verified: "Email confirmed. Log in to continue.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountsEnabled) notFound();
  const query = await searchParams;
  const next = safeNext(query.next);
  if (await getSession()) redirect(next);
  const notice = query.reset ? notices.reset : query.verified ? notices.verified : undefined;
  return (
    <AuthShell
      title="Log in."
      footer={
        <p>
          New to DECOM AI?{" "}
          <Link href="/signup" className="text-link">
            Create an account
          </Link>
        </p>
      }
    >
      <LoginForm google={googleEnabled} next={next} notice={notice} />
    </AuthShell>
  );
}
