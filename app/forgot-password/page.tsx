import Link from "next/link";
import { notFound } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "@/components/auth/forms";
import { accountsEnabled } from "@/lib/accounts";
import { previewLink } from "@/lib/mail";

export const metadata = { title: "Reset your password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountsEnabled) notFound();
  const { sent } = await searchParams;
  const preview = sent ? previewLink(sent) : null;
  return (
    <AuthShell
      title={sent ? "Check your inbox." : "Reset your password."}
      intro={
        <p>
          {sent
            ? "If an account uses that address, we have sent it a link to choose a new password. The link works for 30 minutes."
            : "Enter the email you signed up with. We will send you a link to choose a new password."}
        </p>
      }
      footer={
        <p>
          Remembered it?{" "}
          <Link href="/login" className="text-link">
            Log in
          </Link>
        </p>
      }
    >
      {preview?.link && (
        <div className="mb-6 rounded-sm border border-dashed border-(--line-strong) p-4 text-sm">
          <p className="label text-(--muted)">Review build: email is not sent</p>
          <a href={preview.link} className="text-link mt-2 inline-block">
            Open the reset link
          </a>
        </div>
      )}
      {!sent && <ForgotForm />}
    </AuthShell>
  );
}
