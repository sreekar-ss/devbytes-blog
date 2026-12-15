import { shareImage, shareImageSize } from "@/lib/share-image";
import { siteConfig } from "@/lib/utils";

export const alt = siteConfig.name;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage(
    "Tech and engineering, explained by engineers",
    new URL(siteConfig.url).hostname.replace(/^www\./, "")
  );
}
