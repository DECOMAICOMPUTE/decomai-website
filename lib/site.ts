import type { Metadata } from "next";

export const site = {
  name: "DECOM AI",
  url: "https://decomai.in",
  title: "DECOM AI | GPU compute for AI teams",
  description:
    "GPU machines sized to your AI workload. An engineer helps you size GPU, memory, storage and network, then you run your own software. Now in early access.",
};

// Only production is indexed. Hosts other than Vercel count as production.
export const isPreview = Boolean(process.env.VERCEL_ENV) && process.env.VERCEL_ENV !== "production";

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title: `${title} | ${site.name}`, description, url: path },
    twitter: { title: `${title} | ${site.name}`, description },
  };
}
