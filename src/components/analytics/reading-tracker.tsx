"use client";

import { useReadingSession } from "@/hooks/use-reading-session";

/** Records a view of the post. Renders nothing. */
export function ReadingTracker({ postId }: { postId: string }) {
  useReadingSession(postId);
  return null;
}
