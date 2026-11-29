import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostCard, PostMeta } from "@/components/blog/PostCard";
import { PostCover } from "@/components/blog/PostCover";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { Container } from "@/components/layout/Container";
import { CallToAction } from "@/components/sections/CallToAction";
import { visiblePosts } from "@/data/blog";
import { Markdown } from "@/lib/markdown";
import { readPost } from "@/lib/posts";
import { pageMetadata, site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return visiblePosts.map((post) => ({ slug: post.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = readPost(slug);
  if (!data) return {};
  const { post } = data;
  const base = pageMetadata(`/blog/${post.slug}`, post.title, post.description);
  return {
    ...base,
    openGraph: { ...base.openGraph, type: "article", publishedTime: post.date, authors: [post.author] },
    // Drafts are never indexed, even in a review build.
    robots: post.draft ? { index: false, follow: false } : undefined,
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const data = readPost(slug);
  if (!data) notFound();
  const { post, blocks, headings, minutes } = data;
  const more = visiblePosts.filter((entry) => entry.slug !== post.slug).slice(0, 2);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: site.name, url: site.url },
    publisher: { "@type": "Organization", name: site.name, url: site.url },
    mainEntityOfPage: `${site.url}/blog/${post.slug}`,
  };

  return (
    <>
      <div aria-hidden="true" className="post-progress" />
      <article>
        <header className="tone-paper border-b border-(--line)">
          <Container className="grid gap-10 pb-14 pt-12 md:pb-20 md:pt-16 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-16">
            <div>
              <Link href="/blog" className="label post-back fade-in text-(--muted)">
                <span aria-hidden="true">←</span> Blog
              </Link>
              <p className="label fade-in mt-10 text-(--muted) [--delay:40ms]">{post.category}</p>
              <h1 className="t-statement fade-in mt-5 max-w-[20ch] [--delay:80ms]">{post.title}</h1>
              <p className="fade-in mt-6 max-w-[56ch] text-lead text-(--muted) [--delay:160ms]">{post.description}</p>
              <div className="fade-in mt-8 [--delay:220ms]">
                <PostMeta post={post} minutes={minutes} />
                <p className="label mt-2 text-(--muted)">By {post.author}</p>
              </div>
            </div>
            <PostCover post={post} className="fade-in hidden md:block [--delay:260ms]" />
          </Container>
        </header>

        <div className="tone-paper">
          <Container className="grid grid-cols-1 gap-12 py-14 md:py-20 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
            <aside className="hidden lg:block">
              <div className="sticky top-28">
                <TableOfContents headings={headings} />
              </div>
            </aside>
            <div className="post-body min-w-0 max-w-[68ch]">
              {post.draft && (
                <p className="post-note label">Draft for review. Not published on the live site.</p>
              )}
              <Markdown blocks={blocks} />
            </div>
          </Container>
        </div>
      </article>

      {more.length > 0 && (
        <section className="tone-paper border-t border-(--line)" aria-labelledby="more-posts">
          <Container className="py-16 md:py-20">
            <h2 id="more-posts" className="label text-(--muted)">
              Keep reading
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2">
              {more.map((entry, index) => (
                <li key={entry.slug}>
                  <PostCard post={entry} index={index} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}

      <CallToAction tone="carbon" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </>
  );
}
