"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Re-mounts on every navigation. The first page load is not animated, so the
// headline paints at once; later navigations fade and rise in.
let navigated = false;

export default function Template({ children }: { children: React.ReactNode }) {
  const [animate] = useState(navigated);
  const pathname = usePathname();

  useEffect(() => {
    navigated = true;
  }, []);

  // Once-only entrances for [data-reveal] (see globals.css).
  useEffect(() => {
    const targets = document.querySelectorAll("[data-reveal]:not(.is-in)");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [pathname]);

  return <div className={animate ? "page-enter" : undefined}>{children}</div>;
}
