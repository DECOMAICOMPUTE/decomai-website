import type { BayView } from "@/components/visuals/Bays";
import { blocks, steps, type Workload } from "@/data/content";

const LAST = steps.length - 1;

// The Engine at each step: the whole block, then one bay switched on at a time,
// then your software switched on in the logo's lit position.
export function engineBays(step: number): BayView[] {
  const view: BayView[] = blocks.map((block, index) => {
    const at = index + 1;
    const state = step === at ? "lit" : step > at ? "on" : "off";
    return { id: block.id, label: block.label, state, flicker: state === "lit" };
  });
  view.push({ id: "software", label: "Your software", state: step === LAST ? "lit" : "off", flicker: step === LAST });
  return view;
}

// A workload's own data: the blocks it leans on are solid.
export function workloadBays(workload: Workload, { compact = false } = {}): BayView[] {
  const view: BayView[] = blocks.map((block) => ({
    id: block.id,
    label: block.label,
    state: workload.needs[block.id].level === "primary" ? "solid" : "on",
  }));
  view.push({ id: "software", label: compact ? undefined : "Your software", state: "off" });
  return view;
}
