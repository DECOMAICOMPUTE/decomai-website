import { Container } from "@/components/layout/Container";

export function PageHero({
  label,
  title,
  intro,
  children,
  aside,
}: {
  label: string;
  title: string;
  intro: string;
  children?: React.ReactNode;
  /** A visual for the right-hand side, shown from 768px. */
  aside?: React.ReactNode;
}) {
  return (
    <section className="tone-paper overflow-x-clip border-b border-(--line)">
      <Container className={`pb-16 pt-16 md:pb-24 md:pt-24 ${aside ? "grid items-center gap-10 md:grid-cols-[1fr_1fr] lg:gap-16" : ""}`}>
        <div>
        <p className="label fade-in text-(--muted)">{label}</p>
        <h1 className="t-hero fade-in mt-6 max-w-[16ch] [--delay:60ms]">{title}</h1>
        <p className="fade-in mt-7 max-w-[56ch] text-lead text-(--muted) [--delay:160ms]">{intro}</p>
        {children && <div className="fade-in mt-9 [--delay:260ms]">{children}</div>}
        </div>
        {aside && <div className="hidden md:block">{aside}</div>}
      </Container>
    </section>
  );
}
