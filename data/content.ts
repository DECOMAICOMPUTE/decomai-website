import { hasBlog } from "@/data/blog";
import { hasPricing, pricing } from "@/data/pricing";

// Every statement here must match docs/PRODUCT.md. Do not add capabilities,
// hardware names, regions, numbers or customers that are not confirmed there.

export type BlockId = "gpu" | "memory" | "storage" | "network";

export const blocks: { id: BlockId; label: string }[] = [
  { id: "gpu", label: "GPU" },
  { id: "memory", label: "Memory" },
  { id: "storage", label: "Storage" },
  { id: "network", label: "Network" },
];

export const questions: { block: BlockId; question: string }[] = [
  { block: "gpu", question: "How much GPU does this model need?" },
  { block: "memory", question: "Will it fit in memory?" },
  { block: "storage", question: "Where do the weights and data live?" },
  { block: "network", question: "Can data reach it fast enough?" },
];

// The Decomposition Engine. `block` is the bay that switches on at each step.
export const steps: { title: string; body: string; block?: BlockId | "software" }[] = [
  {
    title: "Your workload",
    body: "It starts as one thing: a model or pipeline you need to run. Sizing it as one thing is where the guesswork comes from.",
  },
  {
    title: "GPU",
    block: "gpu",
    body: "Does the heavy math. It is the first thing to size, and the most expensive thing to get wrong.",
  },
  {
    title: "Memory",
    block: "memory",
    body: "Weights and context have to fit. A model that does not fit in GPU memory does not run, however fast the GPU is.",
  },
  {
    title: "Storage",
    block: "storage",
    body: "Weights, datasets and checkpoints need somewhere to live, and somewhere to load from without keeping GPUs idle.",
  },
  {
    title: "Network",
    block: "network",
    body: "Moves requests in and results out. For real-time work, it can matter as much as the GPU.",
  },
  {
    title: "Your software",
    block: "software",
    body: "Put the blocks back together and switch on your own stack. The software stays yours. The machines fit the work.",
  },
];

export type Emphasis = "primary" | "supporting";

export type Workload = {
  id: string;
  name: string;
  summary: string;
  detail: string;
  needs: Record<BlockId, { level: Emphasis; note: string }>;
};

// A general engineering guide to how these workloads behave, not product specs.
// They are GPU compute use cases the customer runs, never managed services.
export const workloads: Workload[] = [
  {
    id: "llm",
    name: "LLM inference",
    summary: "Long-lived model processes that hold weights in memory and stream tokens back.",
    detail:
      "A language model stays loaded and answers request after request. Most of the sizing comes down to two blocks: whether the weights and context fit, and how quickly the GPU turns them into tokens.",
    needs: {
      gpu: { level: "primary", note: "Sets how fast tokens are generated" },
      memory: { level: "primary", note: "Weights and context must fit in GPU memory" },
      storage: { level: "supporting", note: "Mostly matters when weights load" },
      network: { level: "supporting", note: "Carries the token stream back" },
    },
  },
  {
    id: "voice",
    name: "Voice AI",
    summary: "Real-time pipelines where a short delay is something the listener can hear.",
    detail:
      "Speech arrives, gets transcribed, answered and spoken back, often by several models in turn. The listener hears every pause, so the network matters as much as the GPU.",
    needs: {
      gpu: { level: "primary", note: "Runs speech and language models in turn" },
      memory: { level: "supporting", note: "Has to hold each model in the pipeline" },
      storage: { level: "supporting", note: "Mostly matters at startup" },
      network: { level: "primary", note: "Every hop adds audible delay" },
    },
  },
  {
    id: "vision",
    name: "Computer vision",
    summary: "High-volume images and video, often processed in large batches.",
    detail:
      "Images and video frames move through models in large batches. The GPU sets the pace, but only if storage can keep the data flowing to it.",
    needs: {
      gpu: { level: "primary", note: "Sets how many frames get processed" },
      memory: { level: "supporting", note: "Grows with resolution and batch size" },
      storage: { level: "primary", note: "Image and video data must keep flowing" },
      network: { level: "supporting", note: "Matters most for live streams" },
    },
  },
];

export const howItWorks = [
  { title: "Share your requirements", body: "Tell us about your workload and the GPU capacity you think it needs." },
  { title: "Talk to an engineer", body: "Work through the building blocks with someone who can answer the technical questions." },
  { title: "Run your software", body: "Bring your own stack and run it on GPU machines." },
];

export const cta = { label: "Talk to an Engineer", href: "/contact" };

export type NavItem = {
  label: string;
  href: string;
  children?: { label: string; href: string; description: string }[];
  /** A list that grows (GPUs), shown as a compact two-column grid of one-line links. */
  compact?: { heading: string; items: { label: string; href: string; meta: string }[] };
};

export const navigation: NavItem[] = [
  {
    label: "Platform",
    href: "/platform",
    children: [
      { label: "Building blocks", href: "/platform#blocks", description: "How one workload comes apart" },
      { label: "How it works", href: "/platform#how", description: "From requirements to running" },
    ],
  },
  {
    label: "Workloads",
    href: "/workloads",
    children: workloads.map((workload) => ({
      label: workload.name,
      href: `/workloads#${workload.id}`,
      description: workload.summary,
    })),
  },
  // The Pricing menu appears once real prices are in data/pricing.ts.
  ...(hasPricing
    ? [
        {
          label: "Pricing",
          href: "/pricing",
          children: [
            { label: "GPU memory calculator", href: "/gpu-memory-calculator", description: "Will your model fit?" },
          ],
          compact: {
            heading: "GPUs",
            items: pricing.plans.map((plan) => ({
              label: plan.name,
              href: `/gpus/${plan.id}`,
              meta: `₹${plan.pricePerHour.toLocaleString("en-IN")}/hr`,
            })),
          },
        },
      ]
    : []),
  // The Blog link appears once there is a post to show (data/blog.ts).
  ...(hasBlog ? [{ label: "Blog", href: "/blog" }] : []),
  { label: "Contact", href: "/contact" },
];
