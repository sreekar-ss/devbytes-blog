import { getPostBySlug } from "@/lib/queries";
import { shareImage } from "@/lib/share-image";

type Context = { params: Promise<{ slug: string }> };

/** Link preview picture for posts without a cover image. */
export async function GET(_request: Request, { params }: Context) {
  const data = await getPostBySlug((await params).slug);
  if (!data?.post.published) return new Response("Not found", { status: 404 });

  const image = shareImage(
    data.post.title,
    `${data.author.name}  ·  ${data.post.readingTime} min read`
  );
  image.headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  return image;
}
