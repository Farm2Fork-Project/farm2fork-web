"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { OrderReview, useBuyerReviews } from "@/components/reviews/OrderReview";
import { formatPkr } from "@/lib/format";
import { OrderQr } from "./OrderQr";
import { PortalGate } from "@/components/auth/PortalGate";
import { useLanguage } from "@/components/LanguageContext";
import { ApiClient } from "@/lib/api/client";
import {
  ApiError,
  type ApiOrder,
  type ApiPage,
  type ApiPayment,
  type ApiShipment,
} from "@/lib/api/contracts";
import JourneyRoute from "@/components/trace/JourneyRoute";
import { orderJourney } from "@/lib/trace/journey";

type JourneyDetails = {
  payment?: ApiPayment;
  shipment?: ApiShipment;
  incomplete?: boolean;
};

/**
 * Payment and delivery records for the order's journey. Only the buyer may read
 * payments, and neither lookup may stop the order itself from showing.
 */
async function loadJourneyDetails(
  client: ApiClient,
  order: ApiOrder,
  isBuyer: boolean,
  signal: AbortSignal,
): Promise<JourneyDetails> {
  const [payments, shipment] = await Promise.allSettled([
    isBuyer
      ? client.request<ApiPage<ApiPayment>>("/payments?limit=100", { signal })
      : undefined,
    order.shipmentId
      ? client.request<ApiShipment>(
          `/shipments/${encodeURIComponent(order.shipmentId)}`,
          { signal },
        )
      : undefined,
  ]);
  return {
    payment:
      payments.status === "fulfilled"
        ? payments.value?.data.find((item) => item.orderId === order.id)
        : undefined,
    shipment: shipment.status === "fulfilled" ? shipment.value : undefined,
    incomplete: [payments, shipment].some((item) => item.status === "rejected"),
  };
}

export default function PrivateOrderDetails({ orderId }: { orderId: string }) {
  return (
    <PortalGate role={null}>
      {(user) => (
        <OrderContent key={`${user.id}:${orderId}`} orderId={orderId} buyerId={user.role === "buyer" ? user.id : undefined} />
      )}
    </PortalGate>
  );
}

function OrderContent({ orderId, buyerId }: { orderId: string; buyerId?: string }) {
  const { language, t } = useLanguage();
  const copy = (en: string, ur: string) => (language === "ur" ? ur : en);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    order?: ApiOrder;
    details?: JourneyDetails;
    error?: number;
  }>({});
  useEffect(() => {
    const controller = new AbortController();
    const client = new ApiClient();
    client
      .request<ApiOrder>(`/orders/${encodeURIComponent(orderId)}`, {
        signal: controller.signal,
      })
      .then(async (order) => {
        if (controller.signal.aborted) return;
        setState({ order });
        const details = await loadJourneyDetails(
          client,
          order,
          Boolean(buyerId),
          controller.signal,
        );
        if (!controller.signal.aborted) setState({ order, details });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ error: error instanceof ApiError ? error.status : 0 });
      });
    return () => controller.abort();
  }, [orderId, attempt, buyerId]);
  const money = (value: number) => formatPkr(value, language);
  const order = state.order;
  const canReview = Boolean(buyerId && order?.buyerId === buyerId && order.status === "delivered");
  const reviews = useBuyerReviews(canReview);
  if (!order) {
    if (state.error !== undefined)
      return (
        <div className="trace-page-state" role="alert">
          <h1>
            {state.error === 403
              ? copy(
                  "You do not have access to this order",
                  "آپ کو اس آرڈر تک رسائی حاصل نہیں",
                )
              : state.error === 404
                ? copy("Order not found", "آرڈر نہیں ملا")
                : copy("Could not load this order", "آرڈر لوڈ نہیں ہو سکا")}
          </h1>
          <p>
            {copy(
              "Use the account that placed or manages this order.",
              "وہ اکاؤنٹ استعمال کریں جس نے یہ آرڈر دیا یا جو اسے سنبھالتا ہے۔",
            )}
          </p>
          {state.error === 401 ? (
            <Link
              className="btn btn-primary"
              href={`/login?next=${encodeURIComponent(`/orders/${orderId}`)}`}
            >
              {copy("Sign in", "لاگ ان کریں")}
            </Link>
          ) : (
            <button
              className="btn btn-outline"
              onClick={() => {
                setState({});
                setAttempt((value) => value + 1);
              }}
            >
              {t("trace.retry")}
            </button>
          )}
        </div>
      );
    return (
      <div className="trace-page-state" role="status">
        <div className="app-spinner" />
        <p>{t("trace.loading")}</p>
      </div>
    );
  }
  return (
    <div className="private-order-details">
      <header className="trace-page-intro">
        <p>{copy("Private order details", "آرڈر کی نجی تفصیلات")}</p>
        <h1>
          {copy("Order", "آرڈر")} <bdi>#{order.id.slice(-6).toUpperCase()}</bdi>
        </h1>
      </header>
      {state.details ? (
        <JourneyRoute
          journey={orderJourney(order, state.details.payment, state.details.shipment)}
          kind="order"
          note={state.details.incomplete ? t("journey.detailsMissing") : undefined}
        />
      ) : (
        <div className="jr jr-loading" role="status">
          <div className="app-spinner" aria-hidden="true" />
          <span className="sr-only">{t("trace.loading")}</span>
        </div>
      )}
      <section
        className="scan-product-card"
        aria-label={copy("Order details", "آرڈر کی تفصیلات")}
      >
        <h2>{copy("Items", "اشیاء")}</h2>
        <ul>
          {order.items.map((item, index) => (
            <li key={`${item.productId}:${index}`}>
              <strong>{item.productName}</strong> ·{" "}
              <bdi>
                {item.quantity} {item.unit}
              </bdi>{" "}
              · <bdi>{money(item.subtotal)}</bdi>
            </li>
          ))}
        </ul>
        <dl>
          <dt>{copy("Subtotal", "ذیلی مجموعہ")}</dt>
          <dd>{money(order.totalAmount)}</dd>
          <dt>{copy("Platform fee", "پلیٹ فارم فیس")}</dt>
          <dd>{money(order.platformFeeAmount)}</dd>
          <dt>{copy("Delivery fee", "ڈیلیوری فیس")}</dt>
          <dd>{money(order.deliveryFee ?? 0)}</dd>
          <dt>
            <strong>{copy("Total", "کل رقم")}</strong>
          </dt>
          <dd>
            <strong>{money(order.grandTotal)}</strong>
          </dd>
        </dl>
        <h2>{copy("Delivery address", "ڈیلیوری کا پتہ")}</h2>
        <p>
          {[
            order.shippingAddress.street,
            order.shippingAddress.city,
            order.shippingAddress.province,
            order.shippingAddress.zip,
          ]
            .filter(Boolean)
            .join(", ")}
        </p>
        {canReview && <OrderReview orderId={order.id} model={reviews} />}
        <div className="order-qr-actions">
          <OrderQr orderId={order.id} eligible={order.canViewQr === true} />
          {order.canViewQr === true ? (
            <Link
              href={`/trace/orders/${order.id}`}
              className="btn btn-outline"
            >
              {copy("View journey", "سفر دیکھیں")}
            </Link>
          ) : null}
          <Link href="/" className="btn btn-outline">
            {copy("Back to marketplace", "مارکیٹ میں واپس جائیں")}
          </Link>
        </div>
      </section>
    </div>
  );
}
