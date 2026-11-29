import { notFound, redirect } from "next/navigation";
import { ChangePasswordForm, ProfileForm, SignOutButton } from "@/components/auth/forms";
import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { accountsEnabled, effectiveStatus, missingForReview, statusText } from "@/lib/accounts";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/session";

export const metadata = { title: "Your account", robots: { index: false, follow: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!accountsEnabled) notFound();
  const session = await getSession();
  if (!session) redirect("/login?next=/account");
  const { welcome } = await searchParams;
  const user = session.user;
  const status = effectiveStatus(user.status);
  const missing = missingForReview(user);
  const ctx = await auth.$context;
  const hasPassword = (await ctx.internalAdapter.findAccounts(user.id)).some((account) => account.providerId === "credential");

  return (
    <>
      <section className="tone-paper border-b border-(--line)">
        <Container className="flex flex-wrap items-end justify-between gap-8 pb-12 pt-14 md:pb-16 md:pt-20">
          <div>
            <p className="label fade-in text-(--muted)">Your account</p>
            <h1 className="t-statement fade-in mt-5 [--delay:60ms]">
              {welcome ? `Welcome, ${user.name.split(" ")[0]}.` : user.name}
            </h1>
            <p className="fade-in mt-3 text-(--muted) [--delay:120ms]">
              {user.email}
              {user.company ? ` · ${user.company}` : ""}
            </p>
          </div>
          <div className="fade-in flex gap-3 [--delay:160ms]">
            {user.role === "admin" && (
              <a href="/admin" className="btn btn-secondary">
                All accounts
              </a>
            )}
            <SignOutButton />
          </div>
        </Container>
      </section>

      <section className="tone-paper">
        <Container className="grid gap-14 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16">
          <div>
            <div className="account-status tone-carbon rounded-sm p-6" data-status={status}>
              <p className="label text-dust">Account status</p>
              <p className="t-h2 mt-4">{statusText[status].label}</p>
              <p className="mt-3 text-dust">{statusText[status].body}</p>
              {status !== "declined" && missing.length > 0 && (
                <p className="mt-5 border-t border-(--line) pt-5 text-sm">
                  Add your {missing.join(", ")} under Company details. We need them before we can provide a machine.
                </p>
              )}
            </div>
            <div className="mt-8">
              <ButtonLink href="/contact">Talk to an Engineer</ButtonLink>
            </div>
          </div>

          <div className="grid gap-14">
            <section aria-labelledby="details">
              <h2 id="details" className="t-h3">
                Company details
              </h2>
              <p className="mt-2 max-w-[56ch] text-sm text-(--muted)">
                Indian rules for cloud providers (CERT-In, 2022) ask us to keep a verified name, address and phone number
                for every customer. We use them only for your account and invoices.
              </p>
              <div className="mt-6">
                <ProfileForm
                  profile={{
                    name: user.name,
                    company: user.company ?? "",
                    phone: user.phone ?? "",
                    address: user.address ?? "",
                    gstin: user.gstin ?? "",
                    purpose: user.purpose ?? "",
                  }}
                />
              </div>
            </section>

            {hasPassword && (
              <section aria-labelledby="security" className="border-t border-(--line) pt-12">
                <h2 id="security" className="t-h3">
                  Password
                </h2>
                <div className="mt-6">
                  <ChangePasswordForm />
                </div>
              </section>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
