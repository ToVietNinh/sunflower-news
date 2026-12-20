import { ImageResponse } from "next/og";

export function GET() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#fafafa", color: "#111", borderBottom: "24px solid #e4a41e" }}>
      <div style={{ fontSize: 88, fontWeight: 700 }}>WonderBuzz365</div>
      <div style={{ fontSize: 36, marginTop: 30 }}>Independent Journalism, Culture &amp; Innovation</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
