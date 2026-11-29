import { ogImage, ogSize } from "@/lib/og";

export const alt = "DECOM AI GPU memory calculator: Will your model fit?";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage("GPU memory calculator: will your model fit?");
}
