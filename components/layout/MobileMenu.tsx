"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/brand/Logo";
import { cta, navigation } from "@/data/content";

// Native <dialog> provides the focus trap, Escape handling and focus return.
// The command attributes open it without JavaScript where browsers support them.
export function MobileMenu({ login = false }: { login?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const close = () => dialog.current?.close();

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        {...{ commandfor: "site-menu", command: "show-modal" }}
        onClick={() => !dialog.current?.open && dialog.current?.showModal()}
        aria-label="Open menu"
        className="grid size-12 place-items-center text-paper lg:hidden"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7h18M3 12h18M3 17h18" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        id="site-menu"
        aria-label="Menu"
        className="tone-carbon m-0 h-dvh max-h-none w-full max-w-none p-0"
      >
        <div className="flex h-[72px] items-center justify-between border-b border-(--line) px-4 md:px-6">
          <Logo className="h-7 w-auto text-paper" />
          <button
            type="button"
            {...{ commandfor: "site-menu", command: "close" }}
            onClick={close}
            aria-label="Close menu"
            className="grid size-12 place-items-center"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <nav aria-label="Mobile" className="px-4 pb-10 pt-4 md:px-6">
          <ul>
            {navigation.map((item) => (
              <li key={item.href} className="border-b border-(--line) py-4">
                <Link
                  href={item.href}
                  onClick={close}
                  aria-current={pathname === item.href ? "page" : undefined}
                  className="block py-1 text-2xl font-semibold"
                >
                  {item.label}
                </Link>
                {item.children && (
                  <ul className="mt-2 grid gap-1">
                    {item.children.map((child) => (
                      <li key={child.href}>
                        <Link href={child.href} onClick={close} className="block py-2 text-dust">
                          {child.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {item.compact && (
                  <ul className="mt-1 grid grid-cols-2 gap-x-4">
                    {item.compact.items.slice(0, 8).map((entry) => (
                      <li key={entry.href}>
                        <Link href={entry.href} onClick={close} className="block py-2">
                          <span className="block text-paper/90">{entry.label}</span>
                          <span className="tabular block text-sm text-dust">{entry.meta}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          {login && (
            <Link href="/login" onClick={close} className="btn btn-secondary mt-8 w-full">
              Log in
            </Link>
          )}
          <Link href={cta.href} onClick={close} className={`btn btn-primary w-full ${login ? "mt-3" : "mt-8"}`}>
            {cta.label}
            <span aria-hidden="true" className="btn-bay" />
          </Link>
        </nav>
      </dialog>
    </>
  );
}
