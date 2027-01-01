/**
 * Safepay adds `?order_id=…&tracker=…` to our return URL even when it already
 * has a query, so `mobileOrderId=<id>` arrives as `<id>?order_id=…`. Accept the
 * 24-character id alone or followed by that second `?`, and nothing else.
 */
export function mobileOrderIdFrom(
  value: string | string[] | undefined,
): string | null {
  if (typeof value !== "string") return null;
  return /^([a-f0-9]{24})(?:\/?\?.*)?$/i.exec(value)?.[1] ?? null;
}
