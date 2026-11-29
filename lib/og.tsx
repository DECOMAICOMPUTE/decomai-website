import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

const font = (file: string) => readFileSync(join(process.cwd(), "assets/fonts", file));

// Brand spec: Carbon ground, page title in Plex Sans, symbol bottom-right.
export function ogImage(title: string) {
  const symbol = readFileSync(join(process.cwd(), "public/brand/decom-ai-symbol-dark.svg")).toString("base64");
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 80,
        background: "#15120F",
        color: "#F3F0EA",
        fontFamily: "Plex",
      }}
    >
      <div style={{ fontSize: 26, letterSpacing: 3, color: "#A39A90" }}>DECOMAI.IN</div>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ fontSize: 76, lineHeight: 1.08, maxWidth: 880 }}>{title}</div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/svg+xml;base64,${symbol}`} width={120} height={120} />
      </div>
    </div>,
    { ...ogSize, fonts: [{ name: "Plex", data: font("IBMPlexSans-SemiBold.ttf"), weight: 600 }] },
  );
}
