import { ImageResponse } from "next/og";
import { siteConfig } from "./utils";

export const shareImageSize = { width: 1200, height: 630 };

/** The picture that LinkedIn, X and chat apps show beside a link. */
export function shareImage(title: string, byline: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#09090b",
          color: "#fafafa",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
          <div
            style={{
              width: 60,
              height: 60,
              marginRight: 20,
              borderRadius: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              background: "linear-gradient(135deg, #3b82f6, #9333ea)",
            }}
          >
            {"</>"}
          </div>
          {siteConfig.name}
        </div>
        <div style={{ display: "flex", fontSize: title.length > 70 ? 58 : 70, lineHeight: 1.2 }}>
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#a1a1aa" }}>{byline}</div>
      </div>
    ),
    shareImageSize
  );
}
