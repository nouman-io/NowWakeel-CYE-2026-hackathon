export function parseApiOrigin(value: string | undefined): string {
  const input = value?.trim() || "http://localhost:8000";
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("NEXT_PUBLIC_API_ORIGIN must be an HTTP(S) origin.");
  }

  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    (url.protocol !== "https:" && !(loopback && url.protocol === "http:")) ||
    ![url.origin, `${url.origin}/`].includes(input)
  ) {
    throw new Error("NEXT_PUBLIC_API_ORIGIN must be an HTTPS or loopback HTTP origin.");
  }
  return url.origin;
}
