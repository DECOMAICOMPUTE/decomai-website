import { Section } from "@/components/layout/Section";
import { Exploded } from "@/components/sections/Exploded";
import { TextLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Blueprint } from "@/components/visuals/Blueprint";

// Below 1024px: the 2D blueprint. From 1024px: the exploded 3D drawing (DEC-033).
export function PlatformPreview() {
  return (
    <>
      <div className="lg:hidden">
        <Section tone="carbon">
          <SectionHeading
            label="Building blocks"
            title="Every workload comes apart the same way."
            intro="Four blocks decide which machine a workload needs. Size each one, then switch on your own software."
          />
          <div className="mt-12">
            <Blueprint />
          </div>
          <p className="mt-10" data-reveal>
            <TextLink href="/platform">Explore the platform</TextLink>
          </p>
        </Section>
      </div>
      <div className="hidden lg:block">
        <Exploded />
      </div>
    </>
  );
}
