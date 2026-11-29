import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { accountsEnabled, approvalRequired, effectiveStatus, missingForReview, purposes, statusText } from "@/lib/accounts";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { setStatus } from "./actions";

export const metadata = { title: "Review accounts", robots: { index: false, follow: false } };

type Row = Record<string, unknown> & { id: string; name: string; email: string; emailVerified: boolean; createdAt: Date };

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default async function AdminPage() {
  if (!accountsEnabled) notFound();
  const session = await getSession();
  if (!session) redirect("/login?next=/admin");
  if (session.user.role !== "admin") notFound();

  const ctx = await auth.$context;
  const users = (await ctx.internalAdapter.listUsers(500, 0, { field: "createdAt", direction: "desc" })) as Row[];
  const order = { pending: 0, approved: 1, declined: 2 } as Record<string, number>;
  const rows = [...users].sort((a, b) => (order[String(a.status)] ?? 0) - (order[String(b.status)] ?? 0));
  const pending = rows.filter((row) => effectiveStatus(row.status) === "pending").length;

  return (
    <section className="tone-paper">
      <Container className="py-14 md:py-20">
        <p className="label text-(--muted)">Admin</p>
        <h1 className="t-statement mt-5">{approvalRequired ? "Review accounts." : "Accounts."}</h1>
        <p className="mt-3 text-(--muted)">
          {approvalRequired
            ? `${pending} waiting · ${rows.length} in all. Approve once an engineer has spoken to the customer and their details are complete.`
            : `${rows.length} in all, newest first. Accounts are active once the email is confirmed.`}
        </p>

        <div className="post-table mt-10" tabIndex={0} role="region" aria-label="Accounts">
          <table className="min-w-[60rem]">
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Company</th>
                <th scope="col">Details</th>
                <th scope="col">Signed up</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const missing = missingForReview(row);
                return (
                  <tr key={row.id}>
                    <th scope="row">
                      {row.name}
                      <span className="block text-sm font-normal text-(--muted)">{row.email}</span>
                      {!row.emailVerified && <span className="label block text-error">Email not confirmed</span>}
                    </th>
                    <td>
                      {String(row.company ?? "—")}
                      {row.gstin ? <span className="tabular block text-sm text-(--muted)">GSTIN {String(row.gstin)}</span> : null}
                    </td>
                    <td className="text-sm">
                      {row.phone ? <span className="tabular block">{String(row.phone)}</span> : null}
                      {row.address ? <span className="block text-(--muted)">{String(row.address)}</span> : null}
                      {row.purpose ? (
                        <span className="block text-(--muted)">
                          {purposes.find((purpose) => purpose.id === row.purpose)?.label ?? String(row.purpose)}
                        </span>
                      ) : null}
                      {missing.length > 0 && <span className="block text-error">Missing: {missing.join(", ")}</span>}
                    </td>
                    <td className="tabular text-sm">{date.format(new Date(row.createdAt))}</td>
                    <td>
                      <span className="label block">{statusText[effectiveStatus(row.status)].label}</span>
                      {row.role === "admin" || !approvalRequired ? (
                        row.role === "admin" && <span className="text-sm text-(--muted)">Admin</span>
                      ) : (
                        <form action={setStatus} className="mt-2 flex gap-2">
                          <input type="hidden" name="id" value={row.id} />
                          {row.status !== "approved" && (
                            <button name="status" value="approved" className="btn btn-secondary min-h-10 px-3 text-sm">
                              Approve
                            </button>
                          )}
                          {row.status !== "declined" && (
                            <button name="status" value="declined" className="btn btn-secondary min-h-10 px-3 text-sm">
                              Decline
                            </button>
                          )}
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Container>
    </section>
  );
}
