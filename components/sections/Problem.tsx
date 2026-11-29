import { Section } from "@/components/layout/Section";
import { TextLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { blocks, questions } from "@/data/content";

export function Problem() {
  const label = (id: string) => blocks.find((block) => block.id === id)?.label;

  return (
    <Section>
      <SectionHeading
        statement
        title="AI infrastructure looks like one big problem. It is really four smaller ones."
      />
      <ul className="split-grid mt-14 grid gap-3 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
        {questions.map((item, i) => (
          <li
            key={item.block}
            style={{ "--from": `calc(${1.5 - i} * (100% + 0.75rem))`, "--i": i } as React.CSSProperties}
            className="split-cell flex min-h-56 flex-col justify-between gap-10 rounded-sm border border-(--line) bg-paper p-6 lg:p-7"
          >
            <span className="label text-(--muted)">{label(item.block)}</span>
            <p className="t-h3 max-w-[16ch]">{item.question}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10" data-reveal>
        Answer them one at a time, and the machine you need gets a lot clearer.{" "}
        <TextLink href="/platform#blocks">See how a workload comes apart</TextLink>
      </p>
    </Section>
  );
}
