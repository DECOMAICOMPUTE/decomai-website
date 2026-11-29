import { notFound } from "next/navigation";
import { PostCard } from "@/components/blog/PostCard";
import { Container } from "@/components/layout/Container";
import { CallToAction } from "@/components/sections/CallToAction";
import { PageHero } from "@/components/sections/PageHero";
import { hasBlog, publishedPosts, showDrafts, visiblePosts } from "@/data/blog";
import { pageMetadata } from "@/lib/site";

export const metadata = {
  ...pageMetadata(
    "/blog",
    "Blog",
    "Practical notes on sizing AI workloads: GPU memory, fine-tuning, storage and network, worked through with real arithmetic.",
  ),
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  // Not indexed until a post is published.
  robots: publishedPosts.length > 0 ? undefined : { index: false, follow: true },
};

export default function BlogPage() {
  if (!hasBlog) notFound();
  const [feature, ...rest] = visiblePosts;

  return (
    <>
      <PageHero
        label="Blog"
        title="Notes on sizing AI workloads."
        intro="How much memory a model needs, why training costs more than serving, and what decides the machine. Worked through with the arithmetic, so you can check it."
      />
      <section className="tone-paper" aria-label="Posts">
        <Container className="section-y !pt-14 md:!pt-20">
          {showDrafts && (
            <p className="label mb-8 text-(--muted)">
              Review build: drafts are shown. They do not appear on the live site until approved.
            </p>
          )}
          <PostCard post={feature} feature />
          {rest.length > 0 && (
            <>
              <h2 className="label mt-20 border-b border-(--line) pb-4 text-(--muted)">More posts</h2>
              <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((post, index) => (
                  <li key={post.slug}>
                    <PostCard post={post} index={index} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Container>
      </section>
      <CallToAction tone="carbon" />
    </>
  );
}
