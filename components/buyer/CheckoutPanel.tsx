"use client";
import {
  mapProductToGaItem,
  trackAddPaymentInfo,
  trackAddShippingInfo,
  trackBeginCheckout,
  trackOrderCreated,
  trackPaymentFailed,
  trackPurchaseOnce,
} from "@/lib/analytics/events";
import { formatPkr } from "@/lib/format";
import { useLanguage } from "@/components/LanguageContext";
import { useBuyerCopy } from "@/lib/buyer/use-buyer-copy";

import { FormEvent, useEffect, useState } from "react";
import { IcCart, IcCheckCircle } from "@/components/icons";
import {
  paymentSimulatorEnabled,
  safepayCheckoutUrl,
} from "@/lib/buyer/payment-checkout.ts";
import type { BuyerRepository } from "@/lib/buyer/buyer-repository.ts";
import type { CartFarmerGroup } from "@/lib/cart/cart.ts";
import { cartGroupLabel, toCreateOrderRequest } from "@/lib/cart/cart.ts";
import { orderRetryKey } from "@/lib/cart/order-key.ts";
import type {
  ApiOrderAddress,
  OrderQuote,
  PaymentGateway,
} from "@/lib/api/contracts.ts";
import MapPinPicker from "@/components/maps/MapPinPicker";
import ProvinceCityFields from "@/components/maps/ProvinceCityFields";
import { cityTarget } from "@/lib/geo/pakistan-locations.ts";
import type { GeoPoint } from "@/lib/geo/geo-point.ts";
import { paymentStateLabel } from "@/lib/buyer/order-progress.ts";


type QuoteState =
  | { kind: "ready"; quote: OrderQuote }
  | { kind: "unavailable" };

function paymentStatusBadgeClass(status: string): string {
  if (status === "success") return "badge-soft-green";
  if (status === "failed" || status === "refunded") return "badge-soft-red";
  return "badge-soft-blue";
}

type CheckoutRepository = Pick<
  BuyerRepository,
  "createOrder" | "initiatePayment" | "quoteOrder"
>;

type CheckoutResult = {
  farmerId: string;
  farmName: string;
  /** What the buyer owes for this order, when known. */
  amount?: number;
  paymentStatus: string;
  checkoutUrl?: string;
};

export function CheckoutPanel({
  groups,
  repository,
  onConfirmedFarmers,
  onViewOrders,
  onBusyChange,
  simulatorEnabled = paymentSimulatorEnabled(),
}: {
  onBusyChange?: (busy: boolean) => void;
  groups: CartFarmerGroup[];
  repository: CheckoutRepository;
  onConfirmedFarmers: (farmerIds: string[]) => void;
  onViewOrders: () => void;
  simulatorEnabled?: boolean;
}) {
  const { language } = useLanguage();
  const copy = useBuyerCopy();
  const [address, setAddress] = useState<ApiOrderAddress>({
    street: "",
    city: "",
    province: "",
  });
  const [gateway, setGateway] = useState<PaymentGateway>("safepay");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [results, setResults] = useState<CheckoutResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dropoff, setDropoff] = useState<GeoPoint | null>(null);
  // Keyed by pin + farmer, so a moved pin shows "calculating" until its
  // own quote arrives; a missing entry means the request is in flight.
  const hasAddress = Boolean(address.province && address.city && address.street.trim());
  const [quoteReload, setQuoteReload] = useState(0);
  const [quotes, setQuotes] = useState<Record<string, QuoteState>>({});
  const pinKey = dropoff
    ? JSON.stringify({
        pin: dropoff,
        items: groups.map((group) => ({
          farmerId: group.farmerId,
          items: group.items.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        })),
      })
    : "";

  useEffect(() => {
    if (groups.length === 0) return;
    const items = groups.flatMap((group) =>
      group.items.map((item) => mapProductToGaItem(item.product, item.quantity)),
    );
    const value = groups.reduce(
      (sum, group) =>
        sum +
        group.items.reduce(
          (inner, item) => inner + (item.product.price ?? 0) * item.quantity,
          0,
        ),
      0,
    );
    trackBeginCheckout({
      value,
      itemCount: items.reduce((sum, item) => sum + Number(item.quantity ?? 1), 0),
      farmerGroupCount: groups.length,
      items,
    });
    // Track once per checkout session mount / farmer-group set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups.length]);

  useEffect(() => {
    if (!dropoff) return;
    let cancelled = false;
    const key = `${pinKey}|${quoteReload}`;
    Promise.all(
      groups.map((group) =>
        repository
          .quoteOrder(
            toCreateOrderRequest(group, {
              street: "-",
              city: "-",
              province: "-",
              lat: dropoff.lat,
              lng: dropoff.lng,
            }),
          )
          .then(
            (quote): QuoteState => ({ kind: "ready", quote }),
            (): QuoteState => ({ kind: "unavailable" }),
          )
          .then((result) => {
            if (!cancelled) {
              setQuotes((current) => ({
                ...current,
                [`${key}|${group.farmerId}`]: result,
              }));
            }
            return result;
          }),
      ),
    ).then((allResults) => {
      if (cancelled) return;
      const readyQuotes = allResults.filter(
        (r): r is { kind: "ready"; quote: OrderQuote } => r.kind === "ready",
      );
      if (readyQuotes.length === groups.length && readyQuotes.length > 0) {
        trackAddShippingInfo({
          value: readyQuotes.reduce((sum, r) => sum + r.quote.grandTotal, 0),
          deliveryFee: readyQuotes.reduce((sum, r) => sum + r.quote.deliveryFee, 0),
          farmerGroupCount: groups.length,
          city: address.city || undefined,
          province: address.province || undefined,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dropoff, groups, repository, pinKey, quoteReload, address.city, address.province]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (groups.length === 0 || isSubmitting) return;
    if (!dropoff) {
      setError(
        copy(
          "Pin the drop-off location on the map first; the delivery fee is priced from it.",
        ),
      );
      return;
    }

    if (!hasAddress) {
      setError(copy("Complete the delivery address to place your order."));
      return;
    }

    setIsSubmitting(true);
    onBusyChange?.(true);
    setError(null);
    if (
      !groups.every(
        (group) =>
          quotes[`${pinKey}|${quoteReload}|${group.farmerId}`]?.kind ===
          "ready",
      )
    ) {
      setError(
        copy("Wait for a delivery quote for every farmer before placing orders."),
      );
      setIsSubmitting(false);
      onBusyChange?.(false);
      return;
    }
    const confirmedFarmers: string[] = [];
    const nextResults: CheckoutResult[] = [];

    for (const [index, group] of groups.entries()) {
      try {
        const request = toCreateOrderRequest(group, {
          ...address,
          lat: dropoff.lat,
          lng: dropoff.lng,
        });
        const retry = orderRetryKey(group.farmerId, request);
        const order = await repository.createOrder(request, retry.key);
        retry.forget();
        trackOrderCreated({
          orderId: order.id,
          farmerId: order.farmerId,
          value: order.grandTotal ?? order.totalAmount,
          deliveryFee: order.deliveryFee,
          platformFee: order.platformFeeAmount,
          itemCount: Array.isArray(order.items)
            ? order.items.reduce((sum, item) => sum + item.quantity, 0)
            : group.items.reduce((sum, item) => sum + item.quantity, 0),
        });
        // An order already exists even if its gateway handoff fails. Recover it
        // from Orders instead of creating another order from the same cart group.
        confirmedFarmers.push(group.farmerId);
        const quoted = quotes[`${pinKey}|${quoteReload}|${group.farmerId}`];
        const result: CheckoutResult = {
          farmerId: group.farmerId,
          farmName: cartGroupLabel(group, index),
          amount:
            typeof order.grandTotal === "number"
              ? order.grandTotal
              : quoted?.kind === "ready"
                ? quoted.quote.grandTotal
                : undefined,
          paymentStatus: "not initiated",
        };
        nextResults.push(result);
        const response = await repository.initiatePayment(order.id, gateway);
        result.paymentStatus = response.payment.status;
        result.checkoutUrl = safepayCheckoutUrl(response);
        trackAddPaymentInfo({
          orderId: order.id,
          paymentType: response.payment.gateway ?? gateway,
          value: response.payment.amount,
          currency: response.payment.currency,
        });
        if (response.payment.status === "success") {
          trackPurchaseOnce(order.id, {
            value: order.grandTotal ?? response.payment.amount,
            currency: response.payment.currency,
            shipping: order.deliveryFee,
            paymentType: response.payment.gateway ?? gateway,
            items: group.items.map((item) =>
              mapProductToGaItem(item.product, item.quantity),
            ),
          });
        } else if (response.payment.status === "failed") {
          trackPaymentFailed({
            orderId: order.id,
            paymentType: response.payment.gateway ?? gateway,
            reason: "gateway_failed",
          });
        }
      } catch (checkoutError) {
        const message =
          checkoutError instanceof Error
            ? checkoutError.message
            : copy("Could not place this order.");
        trackPaymentFailed({ paymentType: gateway, reason: message });
        setError(
          `${message} ${copy("Check Orders to see what was saved before trying again.")}`,
        );
        break;
      }
    }

    setResults(nextResults);
    if (confirmedFarmers.length > 0) onConfirmedFarmers(confirmedFarmers);
    setIsSubmitting(false);
    onBusyChange?.(false);
  }

  if (results.length > 0) {
    const unpaid = results.some((result) => result.paymentStatus !== "success");
    return (
      <div className="checkout-panel">
        <div className="card checkout-receipt">
          <IcCheckCircle size={40} color="var(--success)" />
          <h3>
            {results.length === 1
              ? copy("Order placed")
              : copy("{count} orders placed", { count: results.length })}
          </h3>
          <p>
            {unpaid
              ? results.length === 1
                ? copy(
                    "Your order is saved but not confirmed yet. Pay now to confirm it. Payment opens on Safepay's secure page.",
                  )
                : copy(
                    "Your orders are saved but not confirmed yet. Pay for each one to confirm it. Payment opens on Safepay's secure page.",
                  )
              : copy("Your payment is confirmed.")}
          </p>
          <div className="checkout-receipt-list">
            {results.map((result) => (
              <div className="checkout-receipt-row" key={result.farmerId}>
                <div className="flex-between">
                  <span>
                    <strong>{result.farmName}</strong>
                    {result.amount !== undefined ? (
                      <span className="checkout-receipt-amount">
                        {" "}
                        · {formatPkr(result.amount, language)}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={`badge ${paymentStatusBadgeClass(result.paymentStatus)}`}
                  >
                    {copy(paymentStateLabel(result.paymentStatus))}
                  </span>
                </div>
                {result.checkoutUrl ? (
                  <a className="btn btn-primary" href={result.checkoutUrl}>
                    {results.length === 1
                      ? copy("Pay{amount} on Safepay", {
                          amount:
                            result.amount !== undefined
                              ? ` ${formatPkr(result.amount, language)}`
                              : "",
                        })
                      : copy("Pay{amount} to {farm}", {
                          amount:
                            result.amount !== undefined
                              ? ` ${formatPkr(result.amount, language)}`
                              : "",
                          farm: result.farmName,
                        })}
                  </a>
                ) : result.paymentStatus !== "success" ? (
                  <p className="checkout-receipt-note">
                    {copy(
                      "We couldn't open payment for this order. Open Orders and choose Pay to try again.",
                    )}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
          {error ? <p role="alert">{error}</p> : null}
          <button
            className="btn btn-secondary"
            onClick={onViewOrders}
            type="button"
          >
            {copy("View orders")}
          </button>
        </div>
      </div>
    );
  }

  if (groups.length === 0) {
    return (
      <div className="cart-empty">
        <IcCart size={72} />
        <h2>{copy("Your cart is empty")}</h2>
        <p>{copy("Add products from the marketplace to start an order.")}</p>
      </div>
    );
  }

  const allQuoted = groups.every(
    (group) =>
      quotes[`${pinKey}|${quoteReload}|${group.farmerId}`]?.kind === "ready",
  );
  const total =
    dropoff && allQuoted
      ? groups.reduce((sum, group) => {
          const state = quotes[`${pinKey}|${quoteReload}|${group.farmerId}`];
          return sum + (state?.kind === "ready" ? state.quote.grandTotal : 0);
        }, 0)
      : null;
  const several = groups.length > 1;
  const submitLabel = isSubmitting
    ? copy("Placing order…")
    : several
      ? `${copy("Place {count} orders", { count: groups.length })}${total !== null ? ` · ${formatPkr(total, language)}` : ""}`
      : `${copy("Place order")}${total !== null ? ` · ${formatPkr(total, language)}` : ""}`;

  return (
    <form className="checkout-panel" id="checkout" onSubmit={submit}>
      <h3>{copy("Checkout")}</h3>
      <p>
        {several
          ? copy(
              "Your items come from {count} farms, so you'll place {count} orders and pay for each one.",
              { count: groups.length },
            )
          : copy(
              "Add your delivery details, place the order, then pay securely on Safepay.",
            )}
      </p>

      <fieldset
        disabled={isSubmitting}
        style={{ border: 0, margin: 0, padding: 0 }}
      >
        <h4 className="checkout-step">{copy("1. Delivery address")}</h4>
        <ProvinceCityFields
          idPrefix="checkout"
          province={address.province}
          city={address.city}
          onChange={({ province, city }) => {
            if (province !== address.province || city !== address.city) setDropoff(null);
            setAddress((current) => ({ ...current, province, city }));
          }}
        />

        <div className="checkout-address-grid">
          <label>
            {copy("Street, area or landmark")}
            <input
              required
              value={address.street}
              onChange={(event) =>
                setAddress((current) => ({
                  ...current,
                  street: event.target.value,
                }))
              }
            />
          </label>
          <label>
            {copy("ZIP code (optional)")}
            <input
              value={address.zip ?? ""}
              onChange={(event) =>
                setAddress((current) => ({
                  ...current,
                  zip: event.target.value || undefined,
                }))
              }
            />
          </label>
        </div>
        <div className="checkout-dropoff">
          <h4 className="checkout-step">{copy("2. Drop-off location")}</h4>
          <p className="checkout-hint">
            {copy(
              "Pin where the delivery should arrive. The delivery fee is calculated from this pin.",
            )}
          </p>
          <MapPinPicker
            value={dropoff}
            onChange={setDropoff}
            onClear={() => setDropoff(null)}
            purpose="dropoff"
            disabled={isSubmitting}
            city={cityTarget(address.province, address.city)}
          />
        </div>
      </fieldset>

      <h4 className="checkout-step">
        {copy(several ? "3. Your orders" : "3. Your order")}
      </h4>
      <div className="checkout-quotes" aria-live="polite">
        {groups.map((group, index) => {
          const state = quotes[`${pinKey}|${quoteReload}|${group.farmerId}`];
          const label = cartGroupLabel(group, index);
          return (
            <div className="checkout-quote" key={group.farmerId}>
              <span className="checkout-quote-farm">
                {label}
                <small>{group.items.length === 1 ? copy("1 product") : copy("{count} products", { count: group.items.length })}</small>
              </span>
              {!dropoff ? (
                <span className="checkout-quote-note">
                  {copy("Pin the drop-off to see the delivery fee")}
                </span>
              ) : !state ? (
                <span className="checkout-quote-note">
                  {copy("Calculating delivery\u2026")}
                </span>
              ) : state.kind === "unavailable" ? (
                <span className="checkout-quote-error">
                  {copy(
                    "Could not calculate this order. Check availability and the delivery pin, then retry.",
                  )}
                </span>
              ) : (
                <>
                  <span className="checkout-quote-line">
                    <span>{copy("Items")}</span>
                    <span>{formatPkr(state.quote.totalAmount, language)}</span>
                  </span>
                  <span className="checkout-quote-line">
                    <span>{copy("Service fee")}</span>
                    <span>
                      {formatPkr(state.quote.platformFeeAmount, language)}
                    </span>
                  </span>
                  <span className="checkout-quote-line">
                    <span>
                      {copy("Delivery ({distance} km)", {
                        distance: state.quote.deliveryDistanceKm,
                      })}
                    </span>
                    <span>{formatPkr(state.quote.deliveryFee, language)}</span>
                  </span>
                  <span className="checkout-quote-line checkout-quote-total">
                    <span>{copy("Order total")}</span>
                    <strong>{formatPkr(state.quote.grandTotal, language)}</strong>
                  </span>
                </>
              )}
            </div>
          );
        })}
        {several && total !== null ? (
          <div className="checkout-quote-line checkout-grand-total">
            <span>
              {copy("Total for all {count} orders", { count: groups.length })}
            </span>
            <strong>{formatPkr(total, language)}</strong>
          </div>
        ) : null}
      </div>

      {dropoff &&
      !allQuoted &&
      groups.some(
        (group) =>
          quotes[`${pinKey}|${quoteReload}|${group.farmerId}`]?.kind ===
          "unavailable",
      ) ? (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={isSubmitting}
          onClick={() => setQuoteReload((value) => value + 1)}
        >
          {copy("Retry delivery quotes")}
        </button>
      ) : null}
      <h4 className="checkout-step">{copy("4. Payment")}</h4>
      {simulatorEnabled ? (
        <label>
          {copy("Payment method")}
          <select
            disabled={isSubmitting}
            value={gateway}
            onChange={(event) =>
              setGateway(event.target.value as PaymentGateway)
            }
          >
            <option value="safepay">Safepay</option>
            <option value="jazzcash">JazzCash (local simulation)</option>
            <option value="stripe">Stripe (local simulation)</option>
          </select>
        </label>
      ) : (
        <p className="checkout-hint">
          {copy(
            "You'll pay on Safepay's secure page with a card or mobile wallet. Farm2Fork never sees your card details.",
          )}
        </p>
      )}

      {simulatorEnabled ? (
        <p className="checkout-test-note">
          {copy("Test mode: payments here are simulated and no money moves.")}
        </p>
      ) : null}

      <button
        className="cart-shop-btn"
        disabled={isSubmitting || !hasAddress || !dropoff || !allQuoted}
        type="submit"
      >
        {submitLabel}
      </button>
      {!dropoff ? (
        <p className="checkout-hint">
          {copy("Pin the drop-off location to place your order.")}
        </p>
      ) : !hasAddress ? (
        <p className="checkout-hint">{copy("Complete the delivery address to place your order.")}</p>
      ) : null}
      <p className="checkout-hint">
        {several
          ? copy(
              "Next, you'll pay for each order on Safepay. An order isn't confirmed until it's paid.",
            )
          : copy(
              "Next, you'll pay on Safepay. Your order isn't confirmed until it's paid.",
            )}
      </p>

      {error ? <p role="alert">{error}</p> : null}
    </form>
  );
}
