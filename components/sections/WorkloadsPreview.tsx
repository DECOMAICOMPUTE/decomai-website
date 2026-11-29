import Link from "next/link";
import { Section } from "@/components/layout/Section";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Bays } from "@/components/visuals/Bays";
import { workloads } from "@/data/content";
import { workloadBays } from "@/lib/diagrams";

export function WorkloadsPreview() {
  return (
    <Section>
      <SectionHeading
        label="Workloads"
        title="Three common GPU compute use cases."
        intro="You bring and run the software for each. What changes is which blocks the work leans on."
      />
      <ul className="mt-14 grid gap-5 md:grid-cols-3 lg:mt-16">
        {workloads.map((workload, i) => (
          <li key={workload.id} data-reveal style={{ "--i": i } as React.CSSProperties}>
            <Link href={`/workloads#${workload.id}`} data-tilt="" className="card group flex h-full flex-col p-6 lg:p-7">
              <Bays bays={workloadBays(workload, { compact: true })} className="w-full max-w-60" />
              <h3 className="t-h3 mt-8">{workload.name}</h3>
              <p className="mt-2 flex-1 text-(--muted)">{workload.summary}</p>
              <span className="text-link mt-6 self-start">
                Read more
                <span aria-hidden="true" className="arrow">
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p data-reveal className="mt-6 text-sm text-(--muted)">
        Solid bays are the blocks the work leans on most. A general guide, not a specification.
      </p>
    </Section>
  );
}
