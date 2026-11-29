import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: Tell us what you need to run.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("Tell us what you need to run.");
}
