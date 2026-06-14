/**
 * Read-only IPFS metadata resolution via a public gateway.
 *
 * No pinning, no writes — we only READ agent metadata so cards can show
 * name/description/image. If the gateway is unreachable or the URI does not
 * resolve to valid JSON, callers fall back to showing the raw URI.
 */

const IPFS_GATEWAY = "https://ipfs.io/ipfs/";
const FETCH_TIMEOUT_MS = 8000;

export interface AgentMetadata {
  name?: string;
  description?: string;
  role?: string;
  image?: string;
}

/**
 * Convert an ipfs:// (or already-http/data) URI to a directly-usable URL.
 * `data:` URIs pass through unchanged so an <img> can render them inline.
 * Returns null for unsupported/empty schemes so the UI can show the raw URI.
 */
export function ipfsToHttp(uri: string): string | null {
  if (!uri) return null;

  if (uri.startsWith("ipfs://")) {
    let path = uri.slice("ipfs://".length);
    // Tolerate the "ipfs://ipfs/<cid>" variant.
    if (path.startsWith("ipfs/")) path = path.slice("ipfs/".length);
    return `${IPFS_GATEWAY}${path}`;
  }

  if (
    uri.startsWith("https://") ||
    uri.startsWith("http://") ||
    uri.startsWith("data:")
  ) {
    return uri;
  }

  return null;
}

/**
 * Decode an inline `data:application/json` tokenURI into a JSON string.
 * Supports both encodings the registry emits:
 *   data:application/json,<url-encoded-json>   -> decodeURIComponent
 *   data:application/json;base64,<base64-json> -> atob
 * Returns null when the URI is not a JSON data: URI we can decode.
 */
function decodeJsonDataUri(uri: string): string | null {
  if (!uri.startsWith("data:")) return null;

  const comma = uri.indexOf(",");
  if (comma === -1) return null;

  const meta = uri.slice("data:".length, comma).toLowerCase();
  // Only handle JSON payloads; ignore images and other media types here.
  if (!meta.startsWith("application/json")) return null;

  const payload = uri.slice(comma + 1);
  try {
    if (meta.includes(";base64")) {
      return atob(payload);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Shape an already-parsed JSON value into AgentMetadata, or null if not an object. */
function shapeMetadata(data: unknown): AgentMetadata | null {
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  return {
    name: asString(record.name),
    description: asString(record.description),
    role: asString(record.role),
    image: asString(record.image),
  };
}

/**
 * Fetch and shape agent metadata. Never throws — returns null on any failure
 * (bad scheme, gateway down, timeout, non-JSON, aborted) so the caller can
 * fall back to the raw URI.
 *
 * Inline `data:application/json` URIs are decoded synchronously without a
 * network request; ipfs:// and http(s) URIs are fetched via the gateway.
 */
export async function fetchAgentMetadata(
  uri: string,
  parentSignal?: AbortSignal,
): Promise<AgentMetadata | null> {
  const inlineJson = decodeJsonDataUri(uri);
  if (inlineJson !== null) {
    try {
      return shapeMetadata(JSON.parse(inlineJson));
    } catch {
      return null;
    }
  }

  const url = ipfsToHttp(uri);
  if (!url) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  parentSignal?.addEventListener("abort", onParentAbort);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;

    const data: unknown = await res.json();
    return shapeMetadata(data);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
    parentSignal?.removeEventListener("abort", onParentAbort);
  }
}
