import { Container } from "@/components/layout/Container";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="tone-carbon">
      <Container className="section-y">
        <p className="label text-dust">404</p>
        <h1 className="t-hero mt-6 max-w-[14ch]">This page is not switched on.</h1>
        <p className="mt-6 text-lead text-dust">The link may be old, or the page may have moved.</p>
        <ButtonLink href="/" className="mt-9">
          Go to the home page
        </ButtonLink>
      </Container>
    </section>
  );
}
