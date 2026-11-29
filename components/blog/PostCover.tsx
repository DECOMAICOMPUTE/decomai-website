import { Bays, type BayView } from "@/components/visuals/Bays";
import type { Post } from "@/data/blog";
import { blocks as allBlocks } from "@/data/content";

// A post's cover: the lit grid with the building blocks the post covers switched
// on. No stock images and no Signal, so a page of covers keeps its one Signal
// element for the button.
export function PostCover({ post, className = "" }: { post: Post; className?: string }) {
  const bays: BayView[] = allBlocks.map((block) => ({
    id: block.id,
    label: post.blocks.includes(block.id) ? block.label : undefined,
    state: post.blocks.includes(block.id) ? "on" : "off",
  }));

  return (
    <div className={`post-cover ${className}`} aria-hidden="true">
      <span className="label post-cover-tag">{post.category}</span>
      <Bays bays={[...bays, { id: "software", state: "off" }]} className="post-cover-bays" />
    </div>
  );
}
