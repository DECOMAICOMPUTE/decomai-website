import { Container } from "@/components/layout/Container";
import { Bays } from "@/components/visuals/Bays";
import { approvalRequired } from "@/lib/accounts";

// The frame for sign-up, log-in and password pages (DEC-041): the form on Paper,
// and from 1024px a Carbon panel saying what an account is for. No Signal in the
// panel, so the form's button stays the one Signal element on screen.
export function AuthShell({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="tone-paper border-b border-(--line)">
      <Container className="grid gap-12 py-14 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-stretch lg:gap-16">
        <div className="mx-auto w-full max-w-md lg:mx-0 lg:py-6">
          <h1 className="t-statement fade-in">{title}</h1>
          {intro && <div className="fade-in mt-4 text-(--muted) [--delay:80ms]">{intro}</div>}
          <div className="fade-in mt-9 [--delay:140ms]">{children}</div>
          {footer && <div className="fade-in mt-8 border-t border-(--line) pt-6 text-sm text-(--muted) [--delay:200ms]">{footer}</div>}
        </div>
        <aside className="tone-carbon hidden flex-col justify-between rounded-sm p-10 lg:flex" aria-label="About accounts">
          <div>
            <p className="label text-dust">Early access</p>
            <p className="t-h2 mt-5 max-w-[20ch]">Every machine starts with a conversation.</p>
            <ul className="mt-8 grid max-w-[40ch] gap-4 text-dust">
              <li className="auth-point">Your account holds your company details and GPU requirements in one place.</li>
              <li className="auth-point">
                {approvalRequired
                  ? "Our team reviews each new account before any machine is assigned."
                  : "Your account is ready as soon as you confirm your email."}
              </li>
              <li className="auth-point">An engineer helps you size the GPU, memory, storage and network. You run your own software.</li>
            </ul>
          </div>
          <Bays
            className="mt-12 w-40 self-end"
            bays={[
              { id: "gpu", state: "on" },
              { id: "memory", state: "on" },
              { id: "storage", state: "on" },
              { id: "network", state: "on" },
              { id: "software", state: "solid" },
            ]}
          />
        </aside>
      </Container>
    </section>
  );
}
