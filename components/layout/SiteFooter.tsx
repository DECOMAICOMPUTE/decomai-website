import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/layout/Container";
import { Hall } from "@/components/visuals/Hall";
import { navigation } from "@/data/content";
import { hasBlog } from "@/data/blog";
import { hasPricing } from "@/data/pricing";

export function SiteFooter() {
  const columns = navigation.filter((item) => item.children);

  return (
    <footer className="tone-carbon border-t border-(--line)">
      <Container className="pt-16 md:pt-20">
        <figure data-reveal className="hall">
          <Hall />
          <figcaption className="label mt-5 flex justify-between gap-4 text-dust">
            <span>Many dark spaces, one switched on</span>
            <span className="hidden sm:inline">Illustrative</span>
          </figcaption>
        </figure>
      </Container>
      <Container className="grid gap-12 pb-16 pt-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] md:pb-20">
        <div>
          <Logo className="h-8 w-auto text-paper" />
          <p className="mt-5 max-w-xs text-dust">GPU compute for AI teams, in simple building blocks.</p>
          <p className="label mt-6 text-dust">Early access</p>
        </div>
        {columns.map((column) => (
          <nav key={column.href} aria-label={column.label}>
            <p className="label text-dust">{column.label}</p>
            <ul className="mt-4 grid gap-1">
              {[...(column.children ?? []), ...(column.compact?.items ?? [])].map((child) => (
                <li key={child.href}>
                  <Link href={child.href} className="inline-block py-1.5 text-paper/90 hover:text-paper">
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-label="Company">
          <p className="label text-dust">Company</p>
          <ul className="mt-4 grid gap-1">
            {hasPricing && (
              <li>
                <Link href="/pricing" className="inline-block py-1.5 text-paper/90 hover:text-paper">
                  Pricing
                </Link>
              </li>
            )}
            {hasBlog && (
              <li>
                <Link href="/blog" className="inline-block py-1.5 text-paper/90 hover:text-paper">
                  Blog
                </Link>
              </li>
            )}
            <li>
              <Link href="/contact" className="inline-block py-1.5 text-paper/90 hover:text-paper">
                Contact
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
      <Container className="flex flex-wrap items-center justify-between gap-4 border-t border-(--line) py-6 text-sm text-dust">
        <p>© {new Date().getFullYear()} DECOM AI</p>
        <p className="label">decomai.in</p>
      </Container>
    </footer>
  );
}
