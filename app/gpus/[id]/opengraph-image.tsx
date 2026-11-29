import { pricing } from "@/data/pricing";
import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI GPU price";
export const size = ogSize;
export const contentType = "image/png";

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export function generateStaticParams() {
  return pricing.plans.map((plan) => ({ id: plan.id }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const slugOf = (await params).id;
  const plan = pricing.plans.find((entry) => entry.id === slugOf);
  return ogImage(plan ? `${plan.name}, ₹${rupees.format(plan.pricePerHour)} an hour.` : "GPU machines by the hour.");
}
