import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { CallToAction } from "@/components/sections/CallToAction";
import { PageHero } from "@/components/sections/PageHero";
import { ButtonLink, TextLink } from "@/components/ui/Button";
import { GpuStage } from "@/components/visuals/GpuStage";
import { pricing } from "@/data/pricing";
import { estimate, fitLabel, fitOn, formatGb, models, type Fit, type Input } from "@/lib/sizing";
import { pageMetadata, site } from "@/lib/site";

// One page per GPU on the price list (DEC-040). Everything here comes from
// data/pricing.ts and the public arithmetic in lib/sizing.ts.

export const dynamicParams = false;

export function generateStaticParams() {
  return pricing.plans.map((plan) => ({ id: plan.id }));
}

type Props = { params: Promise<{ id: string }> };

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const planFor = (id: string) => pricing.plans.find((plan) => plan.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const plan = planFor((await params).id);
  if (!plan) return {};
  return pageMetadata(
    `/gpus/${plan.id}`,
    `${plan.name} GPU: ₹${rupees.format(plan.pricePerHour)}/hr`,
    `Rent a ${plan.name} with ${plan.memoryGb} GB of memory for ₹${rupees.format(plan.pricePerHour)} per GPU per hour. See which LLMs fit in ${plan.memoryGb} GB, then talk to an engineer to size your machine.`,
  );
}

const columns: { label: string; input: Omit<Input, "model"> }[] = [
  { label: "Serve FP16", input: { mode: "serve", precision: "fp16", context: 8192, requests: 1 } },
  { label: "Serve INT8", input: { mode: "serve", precision: "int8", context: 8192, requests: 1 } },
  { label: "Serve INT4", input: { mode: "serve", precision: "int4", context: 8192, requests: 1 } },
  { label: "LoRA", input: { mode: "lora", precision: "fp16", context: 0, requests: 1 } },
  { label: "QLoRA", input: { mode: "qlora", precision: "fp16", context: 0, requests: 1 } },
];

function FitCell({ fit, gb }: { fit: Fit; gb: number }) {
  return (
    <td className="fit-cell py-3 pr-5" data-fit={fit}>
      <span className="block font-semibold">{fit === "no" ? "No" : fitLabel[fit]}</span>
      <span className="tabular text-sm text-(--muted)">{formatGb(gb)}</span>
    </td>
  );
}

export default async function GpuPage({ params }: Props) {
  const plan = planFor((await params).id);
  if (!plan) notFound();
  const others = pricing.plans.filter((entry) => entry.id !== plan.id);
  const price = `₹${rupees.format(plan.pricePerHour)}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: `${plan.name} GPU, by the hour`,
        description: `${plan.name} with ${plan.memoryGb} GB of GPU memory. Best for: ${plan.bestFor}.`,
        brand: { "@type": "Brand", name: site.name },
        url: `${site.url}/gpus/${plan.id}`,
        offers: {
          "@type": "Offer",
          url: `${site.url}/gpus/${plan.id}`,
          price: plan.pricePerHour,
          priceCurrency: "INR",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: plan.pricePerHour,
            priceCurrency: "INR",
            unitCode: "HUR",
            referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "HUR" },
          },
          seller: { "@type": "Organization", name: site.name, url: site.url },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: site.url },
          { "@type": "ListItem", position: 2, name: "Pricing", item: `${site.url}/pricing` },
          { "@type": "ListItem", position: 3, name: plan.name, item: `${site.url}/gpus/${plan.id}` },
        ],
      },
    ],
  };

  return (
    <>
      <nav aria-label="Breadcrumb" className="tone-paper">
        <Container>
          <ol className="label flex gap-2 pt-8 text-(--muted)">
            <li>
              <Link href="/pricing" className="hover:text-(--fg)">
                Pricing
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-(--fg)">
              {plan.name}
            </li>
          </ol>
        </Container>
      </nav>
      <PageHero
        label={`GPU · ${plan.memoryGb} GB memory`}
        title={`${plan.name}, ${price} an hour.`}
        intro={`${plan.memoryGb} GB of GPU memory, priced per GPU per hour in rupees. Best for: ${plan.bestFor}. An engineer helps you size the rest of the machine, then you run your own software on it.`}
        aside={<GpuStage />}
      >
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <ButtonLink href={`/contact?gpu=${encodeURIComponent(plan.id)}`}>Request this GPU</ButtonLink>
          <TextLink href="/pricing">Compare all GPUs</TextLink>
        </div>
      </PageHero>

      <section className="tone-paper" aria-labelledby="what-fits">
        <Container className="section-y">
          <div data-reveal className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
            <div>
              <p className="label text-(--muted)">What fits</p>
              <h2 id="what-fits" className="t-h2 mt-5 max-w-[20ch]">
                Popular models on one {plan.name}.
              </h2>
            </div>
            <p className="max-w-[52ch] text-(--muted)">
              Serving: weights plus KV cache for one request with 8K tokens of context. More requests at once need more
              cache. LoRA and QLoRA: before activations. &ldquo;Fits&rdquo; leaves a quarter of the card free;
              &ldquo;Tight&rdquo; uses up to 90%.
            </p>
          </div>
          <div data-reveal className="post-table mt-10" tabIndex={0} role="region" aria-label={`Models that fit on ${plan.name}`}>
            <table className="min-w-[44rem]">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  {columns.map((column) => (
                    <th key={column.label} scope="col">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {models.map((model) => (
                  <tr key={model.id}>
                    <th scope="row">
                      <Link href={`/gpu-memory-calculator?model=${model.id}`} className="hover:underline">
                        {model.name}
                      </Link>
                    </th>
                    {columns.map((column) => {
                      const total = estimate({ model, ...column.input }).total;
                      return <FitCell key={column.label} fit={fitOn(total, plan.memoryGb)} gb={total} />;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p data-reveal className="mt-6 text-sm text-(--muted)">
            Estimates, not guarantees. Try your own model, context and load in the{" "}
            <Link href="/gpu-memory-calculator" className="text-link">
              GPU memory calculator
            </Link>
            .
          </p>
        </Container>
      </section>

      <section className="tone-paper border-t border-(--line)" aria-labelledby="other-gpus">
        <Container className="py-16 md:py-20">
          <h2 id="other-gpus" className="label text-(--muted)">
            Other GPUs
          </h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-5">
            {others.map((other, index) => (
              <li key={other.id} data-reveal style={{ "--i": index } as React.CSSProperties}>
                <Link href={`/gpus/${other.id}`} className="card block h-full p-4 sm:p-5">
                  <span className="label block text-(--fg)">{other.name}</span>
                  <span className="mt-3 block text-xl font-semibold tabular">
                    ₹{rupees.format(other.pricePerHour)}
                    <span className="label ml-1 text-(--muted)">/hr</span>
                  </span>
                  <span className="mt-1 block text-sm text-(--muted)">{other.memoryGb} GB</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <CallToAction tone="carbon" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
