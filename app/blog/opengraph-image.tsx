import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: Notes on sizing AI workloads.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("Notes on sizing AI workloads.");
}
