import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: GPU machines, sized to your workload.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("GPU machines, sized to your workload.");
}
