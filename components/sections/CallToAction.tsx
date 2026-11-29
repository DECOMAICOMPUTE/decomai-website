import { Section } from "@/components/layout/Section";
import { ButtonLink } from "@/components/ui/Button";
import { ScrollWords } from "@/components/motion/ScrollWords";
import { cta } from "@/data/content";

export function CallToAction({ tone = "paper" }: { tone?: "carbon" | "paper" }) {
  return (
    <Section tone={tone}>
      <div data-reveal className="cta-block flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="t-statement max-w-[14ch]">
            <ScrollWords text="Tell us what you need to run." />
          </h2>
          <p className="mt-5 max-w-[46ch] text-lead text-(--muted)">
            DECOM AI is in early access. Share your GPU requirements, and an engineer will follow up.
          </p>
        </div>
        <ButtonLink href={cta.href} className="self-start lg:self-auto">
          {cta.label}
        </ButtonLink>
      </div>
    </Section>
  );
}
