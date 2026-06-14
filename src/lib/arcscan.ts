/** ArcScan (Arc Testnet explorer) link helpers. */

const EXPLORER_BASE = "https://testnet.arcscan.app";

export function txUrl(hash: string): string {
  return `${EXPLORER_BASE}/tx/${hash}`;
}

export function addressUrl(address: string): string {
  return `${EXPLORER_BASE}/address/${address}`;
}

/** Truncate a 0x address/hash for display: 0x1234…abcd */
export function shorten(value: string, lead = 6, tail = 4): string {
  if (value.length <= lead + tail + 2) return value;
  return `${value.slice(0, lead)}…${value.slice(-tail)}`;
}
