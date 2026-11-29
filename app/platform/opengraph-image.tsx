import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI: Size the work block by block.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("Size the work block by block.");
}
