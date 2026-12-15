/** Where to go after sign-in. Only paths on this site are allowed. */
export function safePath(path: string | undefined, fallback = "/account"): string {
  return path && /^\/(?![/\\])[^\\\s]*$/.test(path) ? path : fallback;
}
