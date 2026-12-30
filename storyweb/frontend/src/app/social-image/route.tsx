import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export function GET() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: SITE.colors.night, color: "#fff", borderBottom: `24px solid ${SITE.colors.gold}` }}>
      <div style={{ fontSize: 88, fontWeight: 700 }}>{SITE.name}</div>
      <div style={{ fontSize: 36, marginTop: 30 }}>{SITE.tagline}</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
