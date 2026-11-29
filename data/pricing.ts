// DECOM AI's GPU prices. Only confirmed figures go here (docs/PRODUCT.md); the
// pricing page, its menu link and its comparison table are all built from this
// file. While `plans` is empty the page shows "pricing is being finalised" and the
// Pricing menu link stays hidden.

export type GpuPlan = {
  /** URL-safe id, used to prefill the contact form, e.g. "h100-sxm". */
  id: string;
  /** As customers know it, e.g. "H100 SXM". */
  name: string;
  /** GPU memory in GB. */
  memoryGb: number;
  /** A few words, e.g. "LLM training". */
  bestFor: string;
  /** Price in rupees per GPU per hour. */
  pricePerHour: number;
  /** Set only if it is true, e.g. from real usage. Shown as a label on the card. */
  highlight?: string;
};

export const pricing: {
  plans: GpuPlan[];
  /** Shown under the cards, e.g. "Prices exclude 18% GST." Only confirmed notes. */
  notes: string[];
} = {
  // Confirmed by the founder on 2026-11-26 (same line-up and prices as the
  // reference they shared). "Best for" wording is our own.
  plans: [
    { id: "l4", name: "NVIDIA L4", memoryGb: 24, bestFor: "Inference", pricePerHour: 40 },
    { id: "rtx-5090", name: "RTX 5090", memoryGb: 32, bestFor: "Fine-tuning and inference", pricePerHour: 92 },
    { id: "a100-80gb", name: "A100 80GB", memoryGb: 80, bestFor: "Training", pricePerHour: 120 },
    { id: "rtx-6000-pro", name: "RTX 6000 Pro", memoryGb: 96, bestFor: "Large models", pricePerHour: 140 },
    { id: "h100-sxm", name: "H100 SXM", memoryGb: 80, bestFor: "LLM training", pricePerHour: 240 },
    { id: "h200-sxm", name: "H200 SXM", memoryGb: 141, bestFor: "The largest models", pricePerHour: 350 },
  ],
  notes: ["Prices are in rupees, per GPU, per hour."],
};

export const hasPricing = pricing.plans.length > 0;
