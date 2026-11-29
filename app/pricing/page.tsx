import { CallToAction } from "@/components/sections/CallToAction";
import { PageHero } from "@/components/sections/PageHero";
import { PricingPlans } from "@/components/sections/PricingPlans";
import { ButtonLink } from "@/components/ui/Button";
import { GpuStage } from "@/components/visuals/GpuStage";
import { cta } from "@/data/content";
import { hasPricing } from "@/data/pricing";
import { pricing } from "@/data/pricing";
import { pageMetadata, site } from "@/lib/site";

export const metadata = {
  ...pageMetadata(
    "/pricing",
    "Pricing",
    "Hourly prices for DECOM AI GPU machines, in rupees. Talk to an engineer to size the right machine for your workload.",
  ),
  // Not indexed until real prices are published.
  robots: hasPricing ? undefined : { index: false, follow: true },
};

// Each GPU as a product with an hourly price in rupees (DEC-040).
const structuredData = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: pricing.plans.map((plan, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: `${site.url}/gpus/${plan.id}`,
    name: plan.name,
  })),
};

export default function PricingPage() {
  return (
    <>
      <PageHero
        label="Pricing"
        title="Pay for the machine your workload needs."
        aside={<GpuStage />}
        intro={
          hasPricing
            ? "Hourly prices per GPU, in rupees. Not sure which one fits? An engineer will help you size it."
            : "Pricing is being finalised. Tell us what you need to run, and an engineer will come back with a quote."
        }
      >
        {!hasPricing && <ButtonLink href={cta.href}>{cta.label}</ButtonLink>}
      </PageHero>
      {hasPricing && <PricingPlans />}
      <CallToAction tone={hasPricing ? "paper" : "carbon"} />
      {hasPricing && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
      )}
    </>
  );
}
