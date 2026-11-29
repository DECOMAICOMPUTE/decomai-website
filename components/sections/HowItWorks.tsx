import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { howItWorks } from "@/data/content";

// Progress uses a row of bays, as in the brand's carousel system.
export function HowItWorks({ tone = "carbon", id }: { tone?: "carbon" | "paper"; id?: string }) {
  return (
    <Section tone={tone} id={id}>
      <SectionHeading label="How it works" title="Three steps, starting with a conversation." />
      <div aria-hidden="true" className="how-rail mt-14 hidden md:block lg:mt-16" />
      <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
        {howItWorks.map((step, i) => (
          <li key={step.title} data-reveal className="how-step" style={{ "--i": i } as React.CSSProperties}>
            <div aria-hidden="true" className="flex gap-1.5">
              {howItWorks.map((other, j) => (
                <span
                  key={other.title}
                  className={`h-2.5 flex-1 rounded-[1px] border ${
                    j === i ? "border-(--fg) bg-(--fg)" : j < i ? "border-concrete bg-concrete" : "border-(--bay-line)"
                  }`}
                />
              ))}
            </div>
            <p className="label tabular mt-6 text-(--muted)">{String(i + 1).padStart(2, "0")}</p>
            <h3 className="t-h3 mt-2">{step.title}</h3>
            <p className="mt-2 max-w-[34ch] text-(--muted)">{step.body}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
