import { Container } from "@/components/layout/Container";
import { ContactForm } from "@/components/sections/ContactForm";
import { howItWorks } from "@/data/content";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "/contact",
  "Talk to an Engineer",
  "DECOM AI is in early access. Share your GPU requirements, and an engineer will follow up.",
);

export default function ContactPage() {
  return (
    <section className="tone-paper">
      <Container className="grid gap-14 pb-24 pt-16 md:pt-24 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:pb-32">
        <div>
          <p className="label fade-in text-(--muted)">Contact</p>
          <h1 className="t-hero fade-in mt-6 max-w-[12ch] [--delay:60ms]">Tell us what you need to run.</h1>
          <p className="fade-in mt-7 max-w-[44ch] text-lead text-(--muted) [--delay:160ms]">
            DECOM AI is in early access. Share your GPU requirements, and an engineer will follow up.
          </p>
          <div className="fade-in mt-12 [--delay:260ms]">
            <h2 className="label text-(--muted)">What happens next</h2>
            <ol className="mt-4 border-t border-(--line)">
              {howItWorks.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[2.5rem_1fr] border-b border-(--line) py-4">
                  <span className="label tabular pt-1 text-(--muted)">{String(i + 1).padStart(2, "0")}</span>
                  <span>
                    <span className="block font-semibold">{step.title}</span>
                    <span className="text-(--muted)">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="fade-in rounded-sm border border-(--line) p-6 md:p-9 [--delay:200ms] lg:self-start">
          <ContactForm enabled={Boolean(process.env.CONTACT_WEBHOOK_URL)} />
        </div>
      </Container>
    </section>
  );
}
