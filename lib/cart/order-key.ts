import type { CreateOrderRequest } from "@/lib/api/contracts.ts";

/**
 * The retry key for one farmer's order. The same request gets the same key
 * until `forget` is called, so trying again after a lost response returns the
 * order the server already saved instead of creating another.
 *
 * Kept in sessionStorage beside the cart, so it survives leaving checkout or
 * reloading the page; the Map covers browsers that refuse storage.
 */
const memory = new Map<string, string>();

export function orderRetryKey(farmerId: string, request: CreateOrderRequest) {
  const slot = `f2f-order-key:${farmerId}`;
  const signature = JSON.stringify(request);
  let saved = memory.get(slot);
  try {
    saved = window.sessionStorage.getItem(slot) ?? saved;
  } catch {
    // storage blocked
  }
  const [savedKey, ...rest] = saved?.split("\n") ?? [];
  const key = rest.join("\n") === signature ? savedKey : newKey();
  save(slot, `${key}\n${signature}`);
  return { key, forget: () => save(slot, null) };
}

function save(slot: string, value: string | null) {
  if (value === null) memory.delete(slot);
  else memory.set(slot, value);
  try {
    if (value === null) window.sessionStorage.removeItem(slot);
    else window.sessionStorage.setItem(slot, value);
  } catch {
    // storage blocked
  }
}

// randomUUID needs a secure context; getRandomValues works on plain http too.
function newKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
