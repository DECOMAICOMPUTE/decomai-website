import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetForm } from "@/components/auth/forms";
import { accountsEnabled } from "@/lib/accounts";

export const metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountsEnabled) notFound();
  const { token, error } = await searchParams;
  const usable = token && !error;
  return (
    <AuthShell
      title={usable ? "Choose a new password." : "That link did not work."}
      intro={!usable && <p>Reset links work once, for 30 minutes. Ask for a new one.</p>}
    >
      {usable ? (
        <ResetForm token={token} />
      ) : (
        <Link href="/forgot-password" className="btn btn-primary w-full">
          Send a new link
          <span aria-hidden="true" className="btn-bay" />
        </Link>
      )}
    </AuthShell>
  );
}
