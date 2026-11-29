import Link from "next/link";
import { PostCover } from "@/components/blog/PostCover";
import { formatDate, type Post } from "@/data/blog";
import { readingMinutes } from "@/lib/posts";

export function PostMeta({ post, minutes }: { post: Post; minutes: number }) {
  return (
    <p className="label flex flex-wrap gap-x-3 gap-y-1 text-(--muted)">
      {post.draft && <span className="post-draft">Draft</span>}
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      <span aria-hidden="true">·</span>
      <span>{minutes} min read</span>
    </p>
  );
}

// `feature` lays the newest post out wide, cover beside text.
export function PostCard({ post, feature = false, index = 0 }: { post: Post; feature?: boolean; index?: number }) {
  return (
    <article data-reveal style={{ "--i": index } as React.CSSProperties} className="h-full">
      <Link
        href={`/blog/${post.slug}`}
        className={`post-card card group grid h-full ${feature ? "gap-8 p-5 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-12 md:p-6" : "gap-6 p-5"}`}
      >
        <PostCover post={post} />
        <div className="flex flex-col gap-4">
          <PostMeta post={post} minutes={readingMinutes(post.slug)} />
          {feature ? (
            <h2 className="t-statement max-w-[18ch]">{post.title}</h2>
          ) : (
            <h3 className="t-h3">{post.title}</h3>
          )}
          <p className={`text-(--muted) ${feature ? "text-lead max-w-[46ch]" : ""}`}>{post.description}</p>
          <span className="post-read label mt-auto pt-2 text-(--fg)">
            Read the post
            <span aria-hidden="true" className="arrow">
              →
            </span>
          </span>
        </div>
      </Link>
    </article>
  );
}
