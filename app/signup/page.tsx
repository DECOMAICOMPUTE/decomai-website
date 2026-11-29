import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/components/auth/forms";
import { accountsEnabled, approvalRequired, googleEnabled } from "@/lib/accounts";
import { getSession } from "@/lib/session";

export const metadata = { title: "Create an account", robots: { index: false, follow: false } };

export default async function SignUpPage() {
  if (!accountsEnabled) notFound();
  if (await getSession()) redirect("/account");
  return (
    <AuthShell
      title="Create your account."
      intro={<p>{approvalRequired ? "Takes a minute. Our team reviews every account during early access." : "Takes a minute. Confirm your email and your account is ready."}</p>}
      footer={
        <p>
          Already have an account?{" "}
          <Link href="/login" className="text-link">
            Log in
          </Link>
        </p>
      }
    >
      <SignUpForm google={googleEnabled} />
    </AuthShell>
  );
}
