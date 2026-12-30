import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 20, background: SITE.colors.brand, color: "#fff", fontSize: 68, fontWeight: 700 }}>
      {SITE.name[0]}
    </div>,
    size,
  );
}
