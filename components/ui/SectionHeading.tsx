import { Decode } from "@/components/motion/Decode";
import { ScrollWords } from "@/components/motion/ScrollWords";

export function SectionHeading({
  label,
  title,
  intro,
  statement = false,
}: {
  label?: string;
  title: string;
  intro?: string;
  /** Big statements use Plex Sans Condensed, per the brand type scale. */
  statement?: boolean;
}) {
  return (
    <div data-reveal>
      {label && (
        <p className="label mb-5 text-(--muted)">
          <Decode text={label} />
        </p>
      )}
      <h2 className={statement ? "t-statement max-w-[18ch]" : "t-h2 max-w-[26ch]"}>
        {statement ? <ScrollWords text={title} /> : title}
      </h2>
      {intro && <p className="mt-5 max-w-[58ch] text-lead text-(--muted)">{intro}</p>}
    </div>
  );
}
