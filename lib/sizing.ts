import { pricing, type GpuPlan } from "@/data/pricing";

// GPU memory estimates (DEC-040), shared by the calculator and the GPU pages.
// Public arithmetic only: weights = parameters × bytes; KV cache per token =
// 2 × layers × KV heads × head dimension × 2 bytes (FP16 cache); full fine-tuning
// with Adam in mixed precision = 16 bytes per parameter (ZeRO, Rajbhandari et al.
// 2019). Activations are not modelled. These are estimates, never guarantees.

export type ModelPreset = {
  id: string;
  name: string;
  /** Parameters, in billions. */
  params: number;
  layers: number;
  kvHeads: number;
  headDim: number;
};

// From each model's published config.json.
export const models: ModelPreset[] = [
  { id: "llama-3.2-3b", name: "Llama 3.2 3B", params: 3.21, layers: 28, kvHeads: 8, headDim: 128 },
  { id: "mistral-7b", name: "Mistral 7B", params: 7.25, layers: 32, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-7b", name: "Qwen2.5 7B", params: 7.62, layers: 28, kvHeads: 4, headDim: 128 },
  { id: "llama-3.1-8b", name: "Llama 3.1 8B", params: 8.03, layers: 32, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-14b", name: "Qwen2.5 14B", params: 14.7, layers: 48, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-32b", name: "Qwen2.5 32B", params: 32.5, layers: 64, kvHeads: 8, headDim: 128 },
  { id: "llama-3.1-70b", name: "Llama 3.1 70B", params: 70.6, layers: 80, kvHeads: 8, headDim: 128 },
  { id: "qwen2.5-72b", name: "Qwen2.5 72B", params: 72.7, layers: 80, kvHeads: 8, headDim: 128 },
];

export type Mode = "serve" | "lora" | "qlora" | "full";
export type Precision = "fp16" | "int8" | "int4";

export const modes: { id: Mode; label: string; hint: string }[] = [
  { id: "serve", label: "Serve", hint: "Inference: weights plus KV cache" },
  { id: "lora", label: "LoRA", hint: "Frozen 16-bit model, small trained adapters" },
  { id: "qlora", label: "QLoRA", hint: "Frozen 4-bit model, small trained adapters" },
  { id: "full", label: "Full fine-tune", hint: "Every weight trained, with Adam" },
];

export const precisions: { id: Precision; label: string; bytes: number }[] = [
  { id: "fp16", label: "FP16 / BF16", bytes: 2 },
  { id: "int8", label: "FP8 / INT8", bytes: 1 },
  { id: "int4", label: "INT4", bytes: 0.5 },
];

export const contexts = [2048, 4096, 8192, 16384, 32768, 131072];

/** LoRA adapters are assumed to be 1% of the model, at 16 bytes per trained parameter. */
const ADAPTER_SHARE = 0.01;
/** Usable share of a GPU's memory once the runtime and buffers take theirs. */
export const USABLE = 0.9;
/** Under this share of the card, there is comfortable room. */
const COMFORT = 0.75;

export type Estimate = {
  parts: { label: string; gb: number }[];
  total: number;
  /** True when activations are not included (training). */
  excludesActivations: boolean;
};

export type Input = {
  model: Pick<ModelPreset, "params" | "layers" | "kvHeads" | "headDim">;
  mode: Mode;
  precision: Precision;
  context: number;
  requests: number;
};

export function kvBytesPerToken(model: Input["model"]) {
  return 2 * model.layers * model.kvHeads * model.headDim * 2;
}

export function estimate({ model, mode, precision, context, requests }: Input): Estimate {
  const p = model.params; // billions, so p × bytes = GB
  const adapters = p * ADAPTER_SHARE * 16;
  let parts: Estimate["parts"];
  switch (mode) {
    case "serve": {
      const bytes = precisions.find((item) => item.id === precision)?.bytes ?? 2;
      parts = [
        { label: "Weights", gb: p * bytes },
        { label: "KV cache", gb: (kvBytesPerToken(model) * context * requests) / 1e9 },
      ];
      break;
    }
    case "lora":
      parts = [
        { label: "Frozen weights", gb: p * 2 },
        { label: "Adapters and optimizer", gb: adapters },
      ];
      break;
    case "qlora":
      parts = [
        { label: "Frozen 4-bit weights", gb: p * 0.5 },
        { label: "Adapters and optimizer", gb: adapters },
      ];
      break;
    case "full":
      parts = [
        { label: "Weights", gb: p * 2 },
        { label: "Gradients", gb: p * 2 },
        { label: "Optimizer state", gb: p * 12 },
      ];
      break;
  }
  return { parts, total: parts.reduce((sum, part) => sum + part.gb, 0), excludesActivations: mode !== "serve" };
}

export type Fit = "fits" | "tight" | "no";

export function fitOn(total: number, memoryGb: number): Fit {
  if (total <= memoryGb * COMFORT) return "fits";
  if (total <= memoryGb * USABLE) return "tight";
  return "no";
}

export const fitLabel: Record<Fit, string> = { fits: "Fits", tight: "Tight", no: "Too small" };

/** Every GPU on the price list with its fit, cheapest first. */
export function fitsAcross(total: number): { plan: GpuPlan; fit: Fit; share: number }[] {
  return [...pricing.plans]
    .sort((a, b) => a.pricePerHour - b.pricePerHour)
    .map((plan) => ({ plan, fit: fitOn(total, plan.memoryGb), share: total / plan.memoryGb }));
}

/** The cheapest GPU with comfortable room, else the cheapest that fits at all. */
export function bestFit(total: number) {
  const all = fitsAcross(total);
  return all.find((row) => row.fit === "fits") ?? all.find((row) => row.fit === "tight") ?? null;
}

export const formatGb = (gb: number) =>
  gb >= 100 ? `${Math.round(gb)} GB` : gb >= 10 ? `${gb.toFixed(1)} GB` : `${gb.toFixed(2)} GB`;

export const formatTokens = (n: number) => (n >= 1024 ? `${Math.round(n / 1024)}K` : `${n}`);
