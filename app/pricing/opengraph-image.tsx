import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: Pay for the machine your workload needs.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("Pay for the machine your workload needs.");
}
