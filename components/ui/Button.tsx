import Link from "next/link";

// Primary is Signal with Carbon text, and only one appears per screen.
// The small bay glyph slides out on hover.
export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: "primary" | "secondary";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} data-magnetic={variant === "primary" ? "" : undefined} className={`btn btn-${variant} ${className}`}>
      {children}
      <span aria-hidden="true" className="btn-bay" />
    </Link>
  );
}

export function SubmitButton({ disabled, children }: { disabled: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={disabled} className="btn btn-primary w-full">
      {children}
      <span aria-hidden="true" className="btn-bay" />
    </button>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-link">
      {children}
      <span aria-hidden="true" className="arrow">
        →
      </span>
    </Link>
  );
}
