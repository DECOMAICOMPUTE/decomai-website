import { readFileSync } from "node:fs";
import { join } from "node:path";
import { visiblePosts } from "@/data/blog";
import { parseMarkdown } from "@/lib/markdown";

// Server only: reads a post's Markdown from content/blog at build time.
export function readPost(slug: string) {
  const post = visiblePosts.find((entry) => entry.slug === slug);
  if (!post) return null;
  const source = readFileSync(join(process.cwd(), "content/blog", `${slug}.md`), "utf8");
  const { blocks, headings, words } = parseMarkdown(source);
  // About 220 words a minute for technical reading, rounded up.
  return { post, blocks, headings, minutes: Math.max(1, Math.ceil(words / 220)) };
}

export function readingMinutes(slug: string) {
  return readPost(slug)?.minutes ?? 1;
}
