import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { pricing, type GpuPlan } from "@/data/pricing";

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const BAYS = 8;

// Memory as a row of bays, scaled to the largest card: the brand's progress device.
function MemoryBays({ memoryGb, max }: { memoryGb: number; max: number }) {
  const lit = Math.max(1, Math.round((memoryGb / max) * BAYS));
  return (
    <span aria-hidden="true" className="price-bays flex gap-1">
      {Array.from({ length: BAYS }, (_, i) => (
        <span
          key={i}
          data-on={i < lit}
          style={{ "--i": i } as React.CSSProperties}
          className="price-bay h-2 flex-1 rounded-[1px] border"
        />
      ))}
    </span>
  );
}

function PlanCard({ plan, max }: { plan: GpuPlan; max: number }) {
  return (
    <article
      data-tilt=""
      className={`card price-card flex h-full flex-col p-4 sm:p-6 ${plan.highlight ? "tone-carbon" : ""}`}
    >
      {plan.highlight && <p className="label mb-3 self-start text-dust">{plan.highlight}</p>}
      <h3 className="label text-[0.875rem] text-(--fg)">
        <Link href={`/gpus/${plan.id}`} className="hover:underline">
          {plan.name}
        </Link>
      </h3>
      <p className="mt-3 flex items-baseline gap-1">
        <span className="t-statement tabular text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)]">
          ₹{rupees.format(plan.pricePerHour)}
        </span>
        <span className="label text-(--muted)">/hr</span>
      </p>
      <div className="mt-4">
        <MemoryBays memoryGb={plan.memoryGb} max={max} />
      </div>
      <p className="mt-3 text-sm text-(--muted)">
        <span className="tabular text-(--fg)">{plan.memoryGb} GB</span> memory
        <br />
        {plan.bestFor}
      </p>
      <Link href={`/contact?gpu=${encodeURIComponent(plan.id)}`} className="text-link mt-auto self-start pt-6 text-sm">
        Request this GPU
        <span aria-hidden="true" className="arrow">
          →
        </span>
      </Link>
    </article>
  );
}

export function PricingPlans() {
  const plans = pricing.plans;
  const max = Math.max(...plans.map((plan) => plan.memoryGb));
  const from = Math.min(...plans.map((plan) => plan.pricePerHour));

  return (
    <>
      <section className="tone-paper">
        <Container className="pb-28 pt-4 md:pb-28">
          <h2 className="sr-only">GPU prices</h2>
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {plans.map((plan, i) => (
              <li key={plan.id} data-reveal className="h-full" style={{ "--i": i } as React.CSSProperties}>
                <PlanCard plan={plan} max={max} />
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-[60ch] text-(--muted)">
            Not sure how much memory you need?{" "}
            <Link href="/gpu-memory-calculator" className="text-link">
              Try the GPU memory calculator
            </Link>
          </p>
          {pricing.notes.length > 0 && (
            <ul className="mt-6 grid gap-1 text-sm text-(--muted)">
              {pricing.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </Container>
      </section>

      <section className="tone-carbon">
        <Container className="section-y">
          <div data-reveal>
            <p className="label text-dust">Compare</p>
            <h2 className="t-h2 mt-5">Every GPU, side by side.</h2>
          </div>
          <div data-reveal className="mt-10 overflow-x-auto">
            <table className="tabular w-full min-w-[34rem] border-collapse text-left">
              <thead>
                <tr className="label border-b border-(--line) text-dust">
                  <th scope="col" className="py-3 pr-6 font-medium">GPU</th>
                  <th scope="col" className="py-3 pr-6 font-medium">Memory</th>
                  <th scope="col" className="py-3 pr-6 font-medium">Best for</th>
                  <th scope="col" className="py-3 text-right font-medium">Per hour</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr key={plan.id} className="price-row border-b border-(--line)">
                    <th scope="row" className="py-4 pr-6 font-semibold">
                      <Link href={`/gpus/${plan.id}`} className="hover:underline">
                        {plan.name}
                      </Link>
                    </th>
                    <td className="py-4 pr-6 text-dust">{plan.memoryGb} GB</td>
                    <td className="py-4 pr-6 text-dust">{plan.bestFor}</td>
                    <td className="py-4 text-right font-semibold">₹{rupees.format(plan.pricePerHour)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      {/* Phones: a bar with the starting price and the one primary action. */}
      <div className="price-bar tone-paper fixed inset-x-3 bottom-3 z-30 flex items-center justify-between gap-3 rounded-sm border border-(--line) px-4 py-3 md:hidden">
        <p className="leading-tight">
          <span className="block font-semibold tabular">From ₹{rupees.format(from)}/hr</span>
          <span className="text-sm text-(--muted)">Early access</span>
        </p>
        <Link href="/contact" className="btn btn-primary min-h-11 px-4">
          Talk to an Engineer
        </Link>
      </div>
    </>
  );
}
