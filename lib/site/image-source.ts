export function isSafeImageSource(value: string): boolean {
  if (!value || /[\u0000-\u001f\u007f]/.test(value) || value.includes("\\")) return false;

  if (value.startsWith("/")) {
    if (value.startsWith("//")) return false;
    const path = value.split(/[?#]/, 1)[0] ?? "";
    const segments = path.split("/");
    const decodedSegments: string[] = [];
    for (const segment of segments) {
      try {
        const decoded = decodeURIComponent(segment);
        if (decoded === "." || decoded === ".." || decoded.includes("/") || decoded.includes("\\")) {
          return false;
        }
        decodedSegments.push(decoded);
      } catch {
        return false;
      }
    }
    const firstPathSegment = decodedSegments[1]?.toLowerCase();
    if (firstPathSegment === "api" || firstPathSegment === "_next") return false;
    return true;
  }

  if (!/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0 && !url.username && !url.password;
  } catch {
    return false;
  }
}
