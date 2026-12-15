import type { Metadata } from "next";
import { absoluteUrl, siteConfig } from "./utils";

type PageInfo = {
  title: string;
  description: string;
  /** Path on this site, without any ?query. Becomes the page's one official address. */
  path: string;
  image?: string;
};

/** Search and link-preview tags that every public page needs. */
export function pageMetadata({ title, description, path, image }: PageInfo) {
  const images = [image ?? "/opengraph-image"];
  return {
    title,
    description,
    alternates: {
      canonical: absoluteUrl(path),
      types: { "application/rss+xml": absoluteUrl("/feed.xml") },
    },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      siteName: siteConfig.name,
      type: "website",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  } satisfies Metadata;
}
