import Link from "next/link";
import { CallToAction } from "@/components/sections/CallToAction";
import { PageHero } from "@/components/sections/PageHero";
import { WorkloadDetail } from "@/components/sections/WorkloadDetail";
import { workloads } from "@/data/content";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "/workloads",
  "Workloads",
  "LLM inference, voice AI and computer vision as GPU compute use cases. You run the software; the work leans on different building blocks.",
);

export default function WorkloadsPage() {
  return (
    <>
      <PageHero
        label="Workloads"
        title="Different work leans on different blocks."
        intro="Three common GPU compute use cases. You bring and run the software for each. This is a general guide to how the work behaves, not a specification."
      >
        <ul className="flex flex-wrap gap-2">
          {workloads.map((workload) => (
            <li key={workload.id}>
              <Link href={`#${workload.id}`} className="btn btn-secondary min-h-11">
                {workload.name}
              </Link>
            </li>
          ))}
        </ul>
      </PageHero>
      {workloads.map((workload, i) => (
        <WorkloadDetail key={workload.id} workload={workload} tone={i % 2 === 0 ? "carbon" : "paper"} />
      ))}
      <CallToAction tone="paper" />
    </>
  );
}
