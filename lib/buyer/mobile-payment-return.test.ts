import { expect, test } from "vitest";
import { mobileOrderIdFrom } from "./mobile-payment-return";

const id = "507f1f77bcf86cd799439011";

test("reads the order id with or without Safepay's second query string", () => {
  expect(mobileOrderIdFrom(id)).toBe(id);
  expect(mobileOrderIdFrom(`${id}?order_id=`)).toBe(id);
  expect(mobileOrderIdFrom(`${id}?tracker=track_1`)).toBe(id);
});

test("rejects anything that is not exactly one order id", () => {
  for (const value of [undefined, "", "abc", `${id}0`, `${id}evil`, `x${id}`, [id, id]]) {
    expect(mobileOrderIdFrom(value)).toBeNull();
  }
});
