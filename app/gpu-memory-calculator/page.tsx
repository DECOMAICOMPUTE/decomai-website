import { Container } from "@/components/layout/Container";
import { CallToAction } from "@/components/sections/CallToAction";
import { MemoryCalculator } from "@/components/sections/MemoryCalculator";
import { PageHero } from "@/components/sections/PageHero";
import { bestFit, estimate, fitsAcross, formatGb, kvBytesPerToken, models } from "@/lib/sizing";
import { pageMetadata, site } from "@/lib/site";

export const metadata = pageMetadata(
  "/gpu-memory-calculator",
  "GPU memory calculator for LLMs",
  "Estimate the GPU memory an LLM needs to serve or fine-tune: weights, KV cache, LoRA, QLoRA and full fine-tuning. See which GPUs fit, with hourly prices in rupees.",
);

const llama8 = models.find((model) => model.id === "llama-3.1-8b")!;
const llama70 = models.find((model) => model.id === "llama-3.1-70b")!;
const serve8 = estimate({ model: llama8, mode: "serve", precision: "fp16", context: 8192, requests: 1 });
const serve70fp16 = estimate({ model: llama70, mode: "serve", precision: "fp16", context: 8192, requests: 1 });
const serve70int8 = estimate({ model: llama70, mode: "serve", precision: "int8", context: 8192, requests: 1 });
const serve70int4 = estimate({ model: llama70, mode: "serve", precision: "int4", context: 8192, requests: 1 });
const full8 = estimate({ model: llama8, mode: "full", precision: "fp16", context: 0, requests: 1 });
const qlora8 = estimate({ model: llama8, mode: "qlora", precision: "fp16", context: 0, requests: 1 });
const fitNames = (total: number) =>
  fitsAcross(total)
    .filter((row) => row.fit !== "no")
    .map((row) => row.plan.name);

// Answers are computed from the same arithmetic as the calculator, so they cannot drift.
const answers = [
  {
    q: "How much GPU memory does an 8B model need?",
    a: `Llama 3.1 8B in FP16 needs about ${formatGb(serve8.parts[0].gb)} for its weights. One request with 8K tokens of context adds about ${formatGb(serve8.parts[1].gb)} of KV cache, for about ${formatGb(serve8.total)} in all. Each further 8K-token request at the same time adds the same again.${bestFit(serve8.total) ? ` The smallest GPU on our list with room for one such request is the ${bestFit(serve8.total)!.plan.name}.` : ""}`,
  },
  {
    q: "Can a 70B model run on one GPU?",
    a: `Not in FP16: Llama 3.1 70B needs about ${formatGb(serve70fp16.total)} with one 8K-token request, more than any single GPU on our list. In FP8 or INT8 it needs about ${formatGb(serve70int8.total)}, which fits on ${fitNames(serve70int8.total).join(" or ") || "none of them"}. In INT4 it needs about ${formatGb(serve70int4.total)}. Quantization can affect output quality, so test it on your own prompts.`,
  },
  {
    q: "Why does fine-tuning need so much more memory?",
    a: `Full fine-tuning with Adam keeps weights, gradients and optimizer state: about 16 bytes per parameter, or about ${formatGb(full8.total)} for an 8B model before activations. QLoRA freezes a 4-bit copy of the model and trains small adapters, which brings the same model to about ${formatGb(qlora8.total)} before activations.`,
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "GPU memory calculator",
      url: `${site.url}/gpu-memory-calculator`,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: 0, priceCurrency: "INR" },
      publisher: { "@type": "Organization", name: site.name, url: site.url },
    },
    {
      "@type": "FAQPage",
      mainEntity: answers.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export default function CalculatorPage() {
  return (
    <>
      <PageHero
        label="GPU memory calculator"
        title="Will your model fit?"
        intro="Pick a model and what you want to do with it. See how much GPU memory it needs, where that memory goes, and which GPUs on our list can hold it."
      />
      <section className="tone-paper" aria-label="Calculator">
        <Container className="pb-24 pt-14 md:pb-28 md:pt-20">
          <MemoryCalculator />
        </Container>
      </section>

      <section className="tone-paper border-t border-(--line)">
        <Container className="section-y grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16">
          <div data-reveal>
            <p className="label text-(--muted)">How the estimate works</p>
            <h2 className="t-h2 mt-5 max-w-[18ch]">Public arithmetic, not a black box.</h2>
            <p className="mt-5 max-w-[44ch] text-(--muted)">
              Every number above comes from a few formulas you can check by hand. Real usage also depends on your
              software, batch sizes and sequence lengths, so treat the result as a starting point.
            </p>
          </div>
          <dl data-reveal className="grid gap-8">
            <div>
              <dt className="font-semibold">Weights</dt>
              <dd className="mt-2 text-(--muted)">
                Parameters × bytes per parameter: 2 for FP16 or BF16, 1 for FP8 or INT8, 0.5 for INT4. An 8B model in
                FP16 is about 16 GB.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">KV cache</dt>
              <dd className="mt-2 text-(--muted)">
                2 × layers × KV heads × head dimension × 2 bytes, for every token of context and every request served at
                once. For Llama 3.1 8B that is {kvBytesPerToken(llama8).toLocaleString("en-IN")} bytes a token.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Headroom</dt>
              <dd className="mt-2 text-(--muted)">
                The runtime and its buffers need memory too, so an estimate counts as fitting only up to 90% of the
                card, and as comfortable up to 75%.
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Fine-tuning</dt>
              <dd className="mt-2 text-(--muted)">
                Full fine-tuning with Adam: 16 bytes per parameter (ZeRO, Rajbhandari et al., 2019). LoRA and QLoRA:
                the frozen model at 2 or 0.5 bytes per parameter, plus adapters assumed at 1% of the model. Activations
                are not included.
              </dd>
            </div>
          </dl>
        </Container>
      </section>

      <section className="tone-paper border-t border-(--line)" aria-labelledby="calc-questions">
        <Container className="section-y">
          <h2 id="calc-questions" className="t-h2 max-w-[20ch]">
            Common questions
          </h2>
          <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-3">
            {answers.map((item, index) => (
              <div key={item.q} data-reveal style={{ "--i": index } as React.CSSProperties}>
                <h3 className="t-h3">{item.q}</h3>
                <p className="mt-3 text-(--muted)">{item.a}</p>
              </div>
            ))}
          </div>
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
