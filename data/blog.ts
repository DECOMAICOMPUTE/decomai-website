import type { BlockId } from "@/data/content";

// The blog's post list (DEC-039). Each post's text is a Markdown file in
// content/blog/<slug>.md. Add a post here and write its file; nothing else changes.
//
// Every post starts as a draft. Drafts never appear on the live site: they show
// only in builds made with NEXT_PUBLIC_BLOG_DRAFTS=1 (for review), marked "Draft"
// and kept out of search, the sitemap and the feed. Set `draft: false` only once
// the company has approved the post, and set `date` to the day it goes live.
//
// Posts follow the same rules as the rest of the site (docs/SOURCE_OF_TRUTH.md):
// no invented customers, benchmarks, prices, regions or capabilities.

export type Post = {
  /** The URL: /blog/<slug>. Lower case and hyphens; never change it once published. */
  slug: string;
  title: string;
  /** One or two sentences, used on cards, in search results and when shared. */
  description: string;
  /** YYYY-MM-DD. */
  date: string;
  category: string;
  /** The building blocks the post is about. They light up on its cover. */
  blocks: BlockId[];
  author: string;
  draft: boolean;
};

const posts: Post[] = [
  {
    slug: "gpu-memory-for-llm-inference",
    title: "How much GPU memory does your model need?",
    description:
      "Weights, KV cache and headroom: a worked way to tell whether a language model fits on a GPU before you pay for one.",
    date: "2026-11-26",
    category: "Sizing",
    blocks: ["memory", "gpu"],
    author: "DECOM AI",
    draft: true,
  },
  {
    slug: "memory-for-fine-tuning",
    title: "Why fine-tuning needs far more memory than inference",
    description:
      "Gradients and optimizer state can take several times the memory of the model itself. Here is where it goes, and how LoRA and QLoRA cut it.",
    date: "2026-11-26",
    category: "Sizing",
    blocks: ["memory", "storage"],
    author: "DECOM AI",
    draft: true,
  },
  {
    slug: "what-to-bring-to-a-sizing-call",
    title: "What to bring when you talk to an engineer",
    description:
      "The questions that decide which GPU machine fits your workload, grouped by building block, so the first conversation gets to an answer.",
    date: "2026-11-26",
    category: "Guides",
    blocks: ["gpu", "memory", "storage", "network"],
    author: "DECOM AI",
    draft: true,
  },
];

export const showDrafts = process.env.NEXT_PUBLIC_BLOG_DRAFTS === "1";

/** Posts this build shows, newest first. */
export const visiblePosts = posts
  .filter((post) => showDrafts || !post.draft)
  .sort((a, b) => b.date.localeCompare(a.date));

/** Published posts only: for the sitemap and feed, whatever the build. */
export const publishedPosts = visiblePosts.filter((post) => !post.draft);

// The Blog menu link appears once there is something to read.
export const hasBlog = visiblePosts.length > 0;

export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
