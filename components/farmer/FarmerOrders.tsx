"use client";

import { formatPakistanDate, formatPkr } from "@/lib/format";
import { useState } from "react";
import { OrderQr } from "@/components/orders/OrderQr";
import { DeliveryTracking } from "@/components/orders/DeliveryTracking";
import type { ApiOrder, ApiShipment } from "@/lib/api/contracts.ts";
import { orderStatusClass } from "@/lib/status.ts";
import { useLanguage } from "./LanguageContext";

type OrderTab = "active" | "completed";

export default function FarmerOrders({
  orders,
  onRefresh,
  shipments = [],
  shipmentError = false,
  loading = false,
}: {
  orders: ApiOrder[];
  onRefresh?: () => void;
  shipments?: ApiShipment[];
  shipmentError?: boolean;
  loading?: boolean;
}) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<OrderTab>("active");
  const visibleOrders = orders.filter((order) =>
    activeTab === "active"
      ? !["delivered", "cancelled"].includes(order.status)
      : ["delivered", "cancelled"].includes(order.status),
  );

  return (
    <div className="animate-in">
      <div className="page-header mb-6">
        <h1>{t("farmer.orders.title")}</h1>
        <p>{t("farmer.orders.subtitle")}</p>
      </div>

      {onRefresh ? (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? t("flow.loadingOrders") : t("orders.refresh")}
        </button>
      ) : null}
      <div className="orders-tabs">
        <button
          className={`orders-tab ${activeTab === "active" ? "active" : ""}`}
          onClick={() => setActiveTab("active")}
          type="button"
        >
          {t("farmer.orders.tab.active")} (
          {
            orders.filter(
              (order) => !["delivered", "cancelled"].includes(order.status),
            ).length
          }
          )
        </button>
        <button
          className={`orders-tab ${activeTab === "completed" ? "active" : ""}`}
          onClick={() => setActiveTab("completed")}
          type="button"
        >
          {t("farmer.orders.tab.completed")} (
          {
            orders.filter((order) =>
              ["delivered", "cancelled"].includes(order.status),
            ).length
          }
          )
        </button>
      </div>

      <div className="orders-grid">
        {visibleOrders.length === 0 ? (
          <div className="card py-16 text-center">
            <h3 className="text-lg font-bold text-[var(--text-dark)]">
              {t("farmer.orders.noOrders")}
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              {t("farmer.orders.noOrdersDesc").replace(
                "{status}",
                activeTab === "active"
                  ? t("farmer.orders.tab.active").toLowerCase()
                  : t("farmer.orders.tab.completed").toLowerCase(),
              )}
            </p>
          </div>
        ) : (
          visibleOrders.map((order) => (
            <FarmerOrderCard
              key={order.id}
              order={order}
              shipment={shipments.find(
                (shipment) => shipment.orderId === order.id,
              )}
              shipmentError={shipmentError}
            />
          ))
        )}
      </div>
    </div>
  );
}

function FarmerOrderCard({
  order,
  shipment,
  shipmentError,
}: {
  order: ApiOrder;
  shipment?: ApiShipment;
  shipmentError: boolean;
}) {
  const { t, language } = useLanguage();

  return (
    <article className="order-card">
      <div className="order-card-header">
        <div>
          <div className="order-card-id">
            {t("farmer.orders.orderId").replace("{id}", order.id)}
          </div>
          <div className="order-card-date">
            {t("farmer.orders.receivedDate").replace(
              "{date}",
              formatPakistanDate(order.createdAt, language),
            )}
          </div>
        </div>
        <span className={`order-status ${orderStatusClass(order.status)}`}>
          {order.status}
        </span>
      </div>

      <div className="order-items">
        {order.items.map((item) => (
          <div className="order-item-row" key={item.productId}>
            <div className="order-item-name">
              {item.productName}
              <span className="order-item-qty"> x {item.quantity}</span>
            </div>
            <span className="order-item-price">{formatPkr(item.subtotal, language)}</span>
          </div>
        ))}
      </div>

      <div className="order-totals">
        <div className="order-total-row">
          <span>{t("farmer.orders.subtotal")}</span>
          <span>{formatPkr(order.totalAmount, language)}</span>
        </div>
        <div className="order-total-row">
          <span>{t("farmer.orders.platformFee")}</span>
          <span>{formatPkr(order.platformFeeAmount, language)}</span>
        </div>
        {typeof order.deliveryFee === "number" ? (
          <div className="order-total-row">
            <span>{t("orders.deliveryFee")}</span>
            <span>{formatPkr(order.deliveryFee, language)}</span>
          </div>
        ) : null}
        <div className="order-total-row grand">
          <span>{t("farmer.orders.grandTotal")}</span>
          <span>{formatPkr(order.grandTotal, language)}</span>
        </div>
      </div>
      <OrderQr orderId={order.id} eligible={order.canViewQr === true} />
      <DeliveryTracking
        shipment={shipment}
        liveMapFor="farmer"
        unavailable={shipmentError}
        address={order.shippingAddress}
        orderStatus={order.status}
      />
    </article>
  );
}
