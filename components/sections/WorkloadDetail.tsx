import { Section } from "@/components/layout/Section";
import { Replayable } from "@/components/visuals/Replayable";
import { LlmScene, VisionScene, VoiceScene } from "@/components/visuals/WorkloadScenes";
import { blocks, type Workload } from "@/data/content";

const SCENES: Record<string, { label: string; Scene: () => React.JSX.Element }> = {
  llm: { label: "Prompt in, tokens out", Scene: LlmScene },
  voice: { label: "The pause they hear", Scene: VoiceScene },
  vision: { label: "Frames in, batches through", Scene: VisionScene },
};

export function WorkloadDetail({ workload, tone }: { workload: Workload; tone: "carbon" | "paper" }) {
  return (
    <Section id={workload.id} tone={tone}>
      <div className="grid items-start gap-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
        <div>
          <div data-reveal>
            <p className="label text-(--muted)">GPU compute use case</p>
            <h2 className="t-statement mt-5">{workload.name}</h2>
            <p className="mt-5 max-w-[30ch] text-lead">{workload.summary}</p>
            <p className="mt-5 max-w-[60ch] text-(--muted)">{workload.detail}</p>
          </div>
          <dl className="mt-10 border-t border-(--line)">
            {blocks.map((block, i) => {
              const need = workload.needs[block.id];
              const primary = need.level === "primary";
              return (
                <div
                  key={block.id}
                  data-reveal
                  style={{ "--i": i } as React.CSSProperties}
                  className="grid gap-1 border-b border-(--line) py-4 sm:grid-cols-[7rem_1fr_auto] sm:items-baseline sm:gap-6"
                >
                  <dt className="label">{block.label}</dt>
                  <dd className="text-(--muted)">{need.note}</dd>
                  <dd className={primary ? "font-semibold" : "text-(--muted)"}>
                    {primary ? "Leans on this" : "Supporting"}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
        <div data-reveal className="mx-auto w-full max-w-[560px] lg:sticky lg:top-32">
          {SCENES[workload.id] && (
            <Replayable label={SCENES[workload.id].label}>
              {(() => {
                const { Scene } = SCENES[workload.id];
                return <Scene />;
              })()}
            </Replayable>
          )}
        </div>
      </div>
    </Section>
  );
}
