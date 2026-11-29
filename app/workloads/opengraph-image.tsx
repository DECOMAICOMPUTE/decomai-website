import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: Different work leans on different blocks.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("Different work leans on different blocks.");
}
