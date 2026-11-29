import { Container } from "@/components/layout/Container";

export function Section({
  id,
  tone = "paper",
  className = "",
  children,
}: {
  id?: string;
  tone?: "carbon" | "paper";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={`tone-${tone}`}>
      <Container className={`section-y ${className}`}>{children}</Container>
    </section>
  );
}
