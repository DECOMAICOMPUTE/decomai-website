import { CallToAction } from "@/components/sections/CallToAction";
import { Engine } from "@/components/sections/Engine";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PageHero } from "@/components/sections/PageHero";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata(
  "/platform",
  "Platform",
  "Every AI workload comes down to four building blocks: GPU, memory, storage and network. Size them one at a time, then run your own software.",
);

export default function PlatformPage() {
  return (
    <>
      <PageHero
        label="Platform"
        title="Size the work block by block."
        intro="Every AI workload comes down to the same four building blocks. Work through them one at a time, then run your own software on GPU machines that fit."
      />
      <Engine />
      <HowItWorks id="how" tone="paper" />
      <CallToAction tone="carbon" />
    </>
  );
}
