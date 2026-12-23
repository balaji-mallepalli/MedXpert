/**
 * The page address analytics may see: no search terms, codes or anchors, and
 * "[id]" in place of ids. Addresses here can show who a patient is or what
 * they're looking for. Returns null if it can't be read, so nothing is sent.
 */
export function analyticsAddress(address: string) {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  // Our own page names are short words without digits. Anything else is treated as an id.
  const path = url.pathname
    .split("/")
    .map((part) => (part === "" || /^[a-z-]{1,20}$/.test(part) ? part : "[id]"))
    .join("/");
  return url.origin + path;
}
