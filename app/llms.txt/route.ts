import { publishedPosts } from "@/data/blog";
import { workloads } from "@/data/content";
import { hasPricing, pricing } from "@/data/pricing";
import { site } from "@/lib/site";

export const dynamic = "force-static";

// A plain summary for AI assistants and answer engines (llmstxt.org), built from
// the same data as the site, so it says nothing the site does not.
export function GET() {
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    "DECOM AI provides GPU compute infrastructure. Customers run their own software on the machines. There is no public API, CLI or managed model deployment. The primary way to start is to talk to an engineer through the contact form.",
    "",
    "## Pages",
    `- [Home](${site.url}/): what DECOM AI is and how it works`,
    `- [Platform](${site.url}/platform): the building blocks of a GPU machine (GPU, memory, storage, network)`,
    `- [Workloads](${site.url}/workloads): ${workloads.map((workload) => workload.name).join(", ")}`,
    ...(hasPricing ? [`- [Pricing](${site.url}/pricing): hourly GPU prices in rupees`] : []),
    ...(hasPricing ? [`- [GPU memory calculator](${site.url}/gpu-memory-calculator): estimate the memory an LLM needs to serve or fine-tune`] : []),
    `- [Contact](${site.url}/contact): talk to an engineer`,
    ...(hasPricing
      ? [
          "",
          "## GPUs",
          ...pricing.plans.map(
            (plan) =>
              `- [${plan.name}](${site.url}/gpus/${plan.id}): ${plan.memoryGb} GB memory, ₹${plan.pricePerHour.toLocaleString("en-IN")} per GPU per hour. Best for: ${plan.bestFor}.`,
          ),
          ...pricing.notes.map((note) => `- ${note}`),
        ]
      : []),
    ...(publishedPosts.length
      ? ["", "## Blog", ...publishedPosts.map((post) => `- [${post.title}](${site.url}/blog/${post.slug}): ${post.description}`)]
      : []),
    "",
  ];
  return new Response(lines.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
