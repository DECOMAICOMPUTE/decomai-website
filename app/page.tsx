import { CallToAction } from "@/components/sections/CallToAction";
import { Hero } from "@/components/sections/Hero";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PlatformPreview } from "@/components/sections/PlatformPreview";
import { Problem } from "@/components/sections/Problem";
import { WorkloadsPreview } from "@/components/sections/WorkloadsPreview";

export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <PlatformPreview />
      <WorkloadsPreview />
      <HowItWorks />
      <CallToAction />
    </>
  );
}
