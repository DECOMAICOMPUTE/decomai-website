import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResendVerification } from "@/components/auth/forms";
import { accountsEnabled } from "@/lib/accounts";
import { previewLink } from "@/lib/mail";

export const metadata = { title: "Confirm your email", robots: { index: false, follow: false } };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountsEnabled) notFound();
  const { email = "", error } = await searchParams;
  const preview = email ? previewLink(email) : null;
  return (
    <AuthShell
      title={error ? "That link did not work." : "Check your inbox."}
      intro={
        error ? (
          <p>It may have expired or already been used. Send yourself a new one below.</p>
        ) : (
          <p>
            We sent a link to <strong className="text-(--fg)">{email || "your email"}</strong>. Open it to confirm your
            address and finish creating your account.
          </p>
        )
      }
      footer={
        <p>
          Wrong address?{" "}
          <Link href="/signup" className="text-link">
            Sign up again
          </Link>
        </p>
      }
    >
      {preview?.link && (
        <div className="mb-6 rounded-sm border border-dashed border-(--line-strong) p-4 text-sm">
          <p className="label text-(--muted)">Review build: email is not sent</p>
          <a href={preview.link} className="text-link mt-2 inline-block">
            Open the confirmation link
          </a>
        </div>
      )}
      <ResendVerification email={email} />
    </AuthShell>
  );
}
