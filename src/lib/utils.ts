export function cn(
  ...inputs: (string | number | boolean | undefined | null | (string | number | boolean | undefined | null)[])[]
): string {
  return inputs
    .flat()
    .filter((x): x is string => typeof x === "string" && x.trim() !== "")
    .join(" ");
}

export function formatDate(date: Date | number): string {
  const d = typeof date === "number" ? new Date(date) : date;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export function getExcerpt(content: string, maxLength: number = 160): string {
  // Strip markdown syntax
  const plain = content
    .replace(/#{1,6}\s/g, "")
    .replace(/\*\*|__/g, "")
    .replace(/\*|_/g, "")
    .replace(/`{1,3}[^`]*`{1,3}/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\n+/g, " ")
    .trim();

  if (plain.length <= maxLength) return plain;
  return plain.substring(0, maxLength).replace(/\s+\S*$/, "") + "...";
}

/**
 * The site's one official address. thevector.dev redirects here, so every link we
 * publish uses it: search engines otherwise see two sites.
 */
const SITE_URL = "https://www.thevector.dev";

export function absoluteUrl(path: string): string {
  return path === "/" ? SITE_URL : `${SITE_URL}${path}`;
}

export const siteConfig = {
  name: (process.env.NEXT_PUBLIC_SITE_NAME || "The Vector").trim(),
  description: (
    process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
    "Architecture over syntax. A personal archive on architectural intent and human direction in the age of AI."
  ).trim(),
  url: SITE_URL,
};
