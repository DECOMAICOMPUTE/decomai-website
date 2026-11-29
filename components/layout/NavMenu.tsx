"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navigation } from "@/data/content";

function Chevron() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" className="nav-chevron">
      <path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

// Disclosure menus: a click or Enter opens them, hover opens them on pointer
// devices, and Escape or a click elsewhere closes them.
export function NavMenu() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      root.current?.querySelector<HTMLButtonElement>(`[aria-controls="menu-${open}"]`)?.focus();
      setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const hover = (label: string | null) => (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    if (label) setOpen(label);
    else closeTimer.current = window.setTimeout(() => setOpen(null), 140);
  };

  return (
    <nav ref={root} aria-label="Primary" className="hidden items-center gap-8 lg:flex">
      {navigation.map((item) => {
        const current = pathname === item.href || pathname.startsWith(`${item.href}/`);
        if (!item.children) {
          return (
            <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined} className="nav-trigger">
              {item.label}
            </Link>
          );
        }
        const id = item.label.toLowerCase();
        // The compact grid shows at most eight; the overview page lists the rest.
        const compact = item.compact?.items.slice(0, 8) ?? [];
        const more = (item.compact?.items.length ?? 0) > compact.length;
        const expanded = open === id;
        return (
          <div key={item.href} className="relative" onPointerEnter={hover(id)} onPointerLeave={hover(null)}>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={`menu-${id}`}
              aria-current={current ? "page" : undefined}
              onClick={() => setOpen(expanded ? null : id)}
              className="nav-trigger"
            >
              {item.label}
              <Chevron />
            </button>
            {expanded && (
              <div
                id={`menu-${id}`}
                className={`nav-panel absolute left-[-1.25rem] top-full z-50 pt-3 ${item.compact ? "w-[28rem]" : "w-[23rem]"}`}
              >
                <div className="rounded-sm border border-concrete bg-carbon-raised p-2">
                <ul>
                  <li>
                    <Link href={item.href} onClick={() => setOpen(null)} className="nav-item block rounded-xs px-3 py-3">
                      <span className="font-semibold text-paper">{item.label} overview</span>
                    </Link>
                  </li>
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <Link href={child.href} onClick={() => setOpen(null)} className="nav-item block rounded-xs px-3 py-3">
                        <span className="block font-semibold text-paper">{child.label}</span>
                        <span className="mt-0.5 block text-sm leading-snug text-dust">{child.description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {item.compact && (
                  <div className="mt-1 border-t border-concrete px-3 pb-1 pt-4">
                    <p className="label text-dust">{item.compact.heading}</p>
                    <ul className="mt-2 grid grid-cols-2 gap-x-4">
                      {compact.map((entry) => (
                        <li key={entry.href}>
                          <Link
                            href={entry.href}
                            onClick={() => setOpen(null)}
                            className="nav-item -mx-2 flex items-baseline justify-between gap-3 rounded-xs px-2 py-2"
                          >
                            <span className="font-semibold text-paper">{entry.label}</span>
                            <span className="tabular text-sm text-dust">{entry.meta}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {more && (
                      <Link href={item.href} onClick={() => setOpen(null)} className="nav-item -mx-2 mt-1 block rounded-xs px-2 py-2 text-sm text-dust">
                        All {item.compact.heading} <span aria-hidden="true">→</span>
                      </Link>
                    )}
                  </div>
                )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
