"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// "Log in", or "Account" once signed in. A plain fetch after the page is idle,
// so marketing pages do not load the auth library (DEC-041).
export function HeaderAccount() {
  const pathname = usePathname();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let live = true;
    const check = () =>
      fetch("/api/auth/get-session", { credentials: "same-origin" })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => live && setSignedIn(Boolean(data?.user)))
        .catch(() => {});
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 300));
    idle(check);
    return () => {
      live = false;
    };
  }, [pathname]);

  return (
    <Link href={signedIn ? "/account" : "/login"} className="nav-trigger mr-4 hidden sm:inline-flex">
      {signedIn ? "Account" : "Log in"}
    </Link>
  );
}
