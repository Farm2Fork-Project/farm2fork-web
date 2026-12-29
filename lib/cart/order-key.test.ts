import { beforeEach, expect, it } from "vitest";
import { orderRetryKey } from "./order-key.ts";

const request = {
  items: [{ productId: "p1", quantity: 2 }],
  shippingAddress: { street: "1 Mall Road", city: "Lahore", province: "Punjab" },
};

beforeEach(() => window.sessionStorage.clear());

it("repeats the key until the order is confirmed", () => {
  const first = orderRetryKey("farmer-1", request);
  expect(first.key).toMatch(/^[0-9a-f]{32}$/);
  expect(orderRetryKey("farmer-1", request).key).toBe(first.key);

  first.forget();
  expect(orderRetryKey("farmer-1", request).key).not.toBe(first.key);
});

it("uses a new key when the order changes", () => {
  const first = orderRetryKey("farmer-2", request).key;
  const changed = { ...request, items: [{ productId: "p1", quantity: 3 }] };
  expect(orderRetryKey("farmer-2", changed).key).not.toBe(first);
});
