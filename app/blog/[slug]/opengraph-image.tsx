import { visiblePosts } from "@/data/blog";
import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI blog post";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return visiblePosts.map((post) => ({ slug: post.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = visiblePosts.find((entry) => entry.slug === slug);
  return ogImage(post?.title ?? "DECOM AI blog");
}
