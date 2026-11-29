import type { MetadataRoute } from "next";
import { publishedPosts } from "@/data/blog";
import { hasPricing, pricing } from "@/data/pricing";
import { site } from "@/lib/site";

// Drafts never appear here, even in a review build.
const routes = [
  "",
  "/platform",
  "/workloads",
  ...(hasPricing ? ["/pricing", ...pricing.plans.map((plan) => `/gpus/${plan.id}`), "/gpu-memory-calculator"] : []),
  ...(publishedPosts.length ? ["/blog", ...publishedPosts.map((post) => `/blog/${post.slug}`)] : []),
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({ url: `${site.url}${route}` }));
}
