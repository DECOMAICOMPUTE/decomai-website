import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";
import { Decode } from "@/components/motion/Decode";
import { HeroGrid } from "@/components/visuals/HeroGrid";
import { HeroStage } from "@/components/visuals/HeroStage";
import { cta } from "@/data/content";

const HEADLINE = "GPU machines, sized to your workload.";

export function Hero() {
  return (
    <section className="tone-carbon relative overflow-hidden">
      <HeroGrid />
      <Container className="relative grid items-center gap-14 pb-20 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-16 lg:pt-24">
        <div>
          <p className="label fade-in inline-flex items-center gap-2.5 text-dust">
            <span aria-hidden="true" className="h-2 w-3 rounded-[1px] bg-dust" />
            <Decode text="Now in early access" />
          </p>
          <h1 className="t-hero mt-7 max-w-[13ch]">
            {HEADLINE.split(" ").map((word, i) => (
              <span key={i}>
                <span className="rise" style={{ "--i": i } as React.CSSProperties}>
                  {word}
                </span>{" "}
              </span>
            ))}
          </h1>
          <p className="fade-in mt-7 max-w-[40ch] text-lead text-dust [--delay:300ms]">
            Tell an engineer what you need to run. Together you size the GPU, memory, storage and network, then run your own software on it.
          </p>
          <div className="fade-in mt-9 flex flex-col gap-3 sm:flex-row [--delay:420ms]">
            <ButtonLink href={cta.href}>{cta.label}</ButtonLink>
            <ButtonLink href="/platform" variant="secondary">
              See how it works
            </ButtonLink>
          </div>
        </div>

        <div>
          <HeroStage />
          <p className="mt-4 flex justify-between gap-3">
            <span className="label text-dust">Your software, switched on</span>
            <span className="label text-dust">Illustrative</span>
          </p>
        </div>
      </Container>
      <Container className="relative pb-16 lg:pb-20">
        <div data-reveal className="grid gap-4 border-t border-(--line) pt-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <p className="label pt-1.5 text-dust">Why DECOM AI</p>
          <p className="max-w-[46ch] text-lead text-paper">
            Big clouds hand you a catalogue of instance types and leave the sizing to you. DECOM AI starts with your
            workload.
          </p>
        </div>
      </Container>
    </section>
  );
}
