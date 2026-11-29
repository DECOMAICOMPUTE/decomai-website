import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/layout/Container";
import { HeaderAccount } from "@/components/auth/HeaderAccount";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { NavMenu } from "@/components/layout/NavMenu";
import { cta } from "@/data/content";
import { accountsEnabled } from "@/lib/accounts";

// The header's CTA is secondary, so each screen keeps one Signal button.
export function SiteHeader() {
  return (
    <header className="site-header tone-carbon sticky top-0 z-40">
      <Container className="flex h-[72px] items-center justify-between gap-8">
        <Link href="/" aria-label="DECOM AI home" className="shrink-0 py-2">
          <Logo lightsOn className="h-7 w-auto text-paper" />
        </Link>
        <div className="flex flex-1 items-center justify-end gap-10 lg:justify-between">
          <NavMenu />
          <div className="flex items-center gap-2">
            {accountsEnabled && <HeaderAccount />}
            <Link href={cta.href} className="btn btn-secondary hidden min-h-11 sm:inline-flex">
              {cta.label}
            </Link>
            <MobileMenu login={accountsEnabled} />
          </div>
        </div>
      </Container>
    </header>
  );
}
