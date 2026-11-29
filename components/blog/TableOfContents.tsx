"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/markdown";

// "On this page", with the section being read marked as you scroll.
export function TableOfContents({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const targets = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((element): element is HTMLElement => element !== null);
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      // A band near the top of the screen: the heading you have just scrolled past.
      { rootMargin: "-96px 0px -70% 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <nav aria-label="On this page" className="post-toc">
      <p className="label text-(--muted)">On this page</p>
      <ol className="mt-4 grid gap-1 border-l border-(--line)">
        {headings
          .filter((heading) => heading.level === 2)
          .map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                aria-current={active === heading.id ? "location" : undefined}
                className="post-toc-link"
              >
                {heading.text}
              </a>
            </li>
          ))}
      </ol>
    </nav>
  );
}
