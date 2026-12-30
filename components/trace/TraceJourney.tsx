"use client";

import { useState, type ReactNode } from "react";
import {
  IcAlert,
  IcBadgeCheck,
  IcCard,
  IcCheckCircle,
  IcClock,
  IcHourglass,
  IcLock,
  IcMapPin,
  IcPackage,
  IcRefresh,
  IcShield,
  IcStore,
  IcTruck,
  IcUser,
} from "@/components/icons";
import { useLanguage } from "../LanguageContext";
import JourneyRoute from "./JourneyRoute";
import { useReveal } from "@/lib/react/use-reveal";
import { journeySteps, productLanes, type JourneyStep } from "@/lib/trace/journey.ts";
import {
  type ProductTrace,
  type TraceEvent,
  type TraceEventType,
  type TraceLedgerStatus,
  shortenTxHash,
} from "@/lib/trace/trace-repository.ts";

type Role = "farmer" | "buyer" | "transporter" | "admin";

const EVENT_META: Record<TraceEventType, { icon: ReactNode; role: Role }> = {
  listed: { icon: <IcStore size={16} />, role: "farmer" },
  payment_confirmed: { icon: <IcCard size={16} />, role: "buyer" },
  shipment_assigned: { icon: <IcUser size={16} />, role: "transporter" },
  shipment_picked_up: { icon: <IcPackage size={16} />, role: "transporter" },
  shipment_in_transit: { icon: <IcTruck size={16} />, role: "transporter" },
  shipment_delivered: { icon: <IcCheckCircle size={16} />, role: "transporter" },
  shipment_failed: { icon: <IcAlert size={16} />, role: "transporter" },
  shipment_issue_reported: { icon: <IcAlert size={16} />, role: "transporter" },
  shipment_reassigned: { icon: <IcUser size={16} />, role: "admin" },
  shipment_resumed: { icon: <IcTruck size={16} />, role: "admin" },
  shipment_returned: { icon: <IcRefresh size={16} />, role: "admin" },
};

export type TraceOrigin = "verified" | "pending" | "missing" | "unverified";

/** How far the listing's origin record can be trusted, from the ledger state. */
export function traceOrigin(trace: ProductTrace): TraceOrigin {
  const listedEvent = trace.events.find((event) => event.type === "listed");
  const originOnChain = listedEvent?.ledger.onChain;
  if (trace.summary.originVerified) return "verified";
  if (originOnChain === "mismatch" || originOnChain === "not_found") {
    return "unverified";
  }
  return listedEvent ? "pending" : "missing";
}

/** Replaces `{name}` placeholders in a translated template. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/**
 * Renders a product's public provenance: the listing and its farm, the
 * ledger-verification state of its origin, and every supply-chain event with
 * its own Hyperledger Fabric proof. Pending/failed ledger states are shown as
 * exactly that, never as verified.
 */
export default function TraceJourney({ trace }: { trace: ProductTrace }) {
  const { t, language } = useLanguage();
  const dateFormat = new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const formatDate = (iso: string) => dateFormat.format(new Date(iso));

  const { product, farmer, events, summary } = trace;
  const origin = traceOrigin(trace);
  const revealRef = useReveal<HTMLOListElement>();
  const lanes = productLanes(trace);
  const [laneIndex, setLaneIndex] = useState(0);
  const lane = lanes[laneIndex] ?? lanes[0];
  // With several deliveries, the steps follow the one being looked at.
  const steps = journeySteps(events).filter(
    (step) =>
      lanes.length === 1 ||
      !step.type.startsWith("shipment_") ||
      (step.reference ?? "") === lane.reference,
  );
  const farmPlace = [farmer?.city, farmer?.province].filter(Boolean).join(", ");

  return (
    <>
      {lanes.length > 1 ? (
        <div className="jr-lanes" role="group" aria-label={t("journey.lanes")}>
          {lanes.map((item, index) => (
            <button
              key={item.reference ?? "waiting"}
              type="button"
              className="jr-lane"
              aria-pressed={item === lane}
              onClick={() => setLaneIndex(index)}
            >
              {item.reference
                ? fill(t("trace.reference.delivery"), { ref: item.reference })
                : t("journey.lane.waiting")}
              {" · "}
              {t(`journey.${item.journey.phase}`)}
            </button>
          ))}
        </div>
      ) : null}
      <JourneyRoute
        key={lane.reference ?? "waiting"}
        journey={lane.journey}
        kind="product"
      />
      <div className="scan-results-container">
      <aside className="scan-product-sidebar">
        <div className="scan-product-card">
          <div className={`trace-origin trace-origin--${origin}`} role="status">
            <span className="trace-origin-icon" aria-hidden="true">
              {origin === "verified" ? (
                <IcBadgeCheck size={22} />
              ) : origin === "unverified" ? (
                <IcAlert size={22} />
              ) : origin === "pending" ? (
                <IcHourglass size={22} />
              ) : (
                <IcShield size={22} />
              )}
            </span>
            <div>
              <strong>{t(`trace.origin.${origin}`)}</strong>
              <p>{t(`trace.origin.${origin}Desc`)}</p>
            </div>
          </div>

          {product.imageUrl ? (
            // Product images are arbitrary external URLs from the listing.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="trace-product-image" src={product.imageUrl} alt="" />
          ) : null}

          <div className="scan-product-info">
            <h2>{product.name}</h2>
            <p className="scan-product-status">
              {t(`trace.status.${product.status}`)}
            </p>

            <div className="scan-divider" />

            <div className="scan-detail-row">
              <span className="detail-label">{t("trace.farm")}</span>
              <span className="detail-value">
                {farmer ? (
                  <>
                    {farmer.farmName}
                    {farmPlace ? <span className="trace-muted"> · {farmPlace}</span> : null}
                  </>
                ) : (
                  <span className="trace-muted">{t("trace.farmUnknown")}</span>
                )}
              </span>
            </div>
            <div className="scan-detail-row">
              <span className="detail-label">{t("trace.grade")}</span>
              <span className="detail-value">
                {product.qualityGrade
                  ? fill(t("trace.gradeValue"), { grade: product.qualityGrade })
                  : t("trace.gradeNone")}
              </span>
            </div>
            <div className="scan-detail-row">
              <span className="detail-label">{t("trace.listedOn")}</span>
              <span className="detail-value">{formatDate(product.listedAt)}</span>
            </div>
            <div className="scan-detail-row">
              <span className="detail-label">{t("trace.productId")}</span>
              <span className="detail-value trace-mono" dir="ltr">
                {product.id}
              </span>
            </div>
          </div>
        </div>
      </aside>

      <section className="scan-timeline-container" aria-labelledby="trace-journey-title">
        <div className="trace-journey-head">
          <h3 id="trace-journey-title" className="timeline-title">
            {t("trace.journey")}
          </h3>
          {summary.totalEvents > 0 ? (
            <span className="trace-progress">
              {fill(t("trace.ledgerProgress"), {
                confirmed: summary.confirmedEvents,
                total: summary.totalEvents,
              })}
            </span>
          ) : null}
        </div>

        {summary.ledgerCheck === "unavailable" && summary.confirmedEvents > 0 ? (
          <p className="trace-check-note">{t("trace.ledgerCheckUnavailable")}</p>
        ) : null}

        {events.length === 0 ? (
          <p className="trace-empty">{t("trace.empty")}</p>
        ) : (
          <ol className="scan-timeline" ref={revealRef}>
            {steps.map((step) => (
              <TraceEventItem key={step.id} event={step} formatDate={formatDate} />
            ))}
          </ol>
        )}
      </section>
      </div>
    </>
  );
}

export function TraceEventItem({
  event,
  formatDate,
}: {
  event: JourneyStep;
  formatDate: (iso: string) => string;
}) {
  const { t } = useLanguage();
  const meta = EVENT_META[event.type];
  const failedEvent =
    event.type === "shipment_failed" || event.type === "shipment_issue_reported";
  const recorded = event.ledgers.every((ledger) => ledger.status === "confirmed");
  const proofs = event.ledgers.map((ledger, index) => (
    <LedgerProof key={index} status={ledger.status} ledger={ledger} />
  ));
  const referenceKey =
    event.type === "payment_confirmed" ? "trace.reference.sale" : "trace.reference.delivery";

  return (
    <li className="scan-tl-item" data-reveal>
      <div
        className={`scan-tl-dot ${
          recorded && !failedEvent ? "active" : ""
        } ${failedEvent ? "trace-dot--failed" : ""}`}
        aria-hidden="true"
      >
        {meta.icon}
      </div>
      <div className="scan-tl-card">
        <div className="scan-tl-card-header">
          <div>
            <h3>{t(`trace.event.${event.type}`)}</h3>
            <div className="trace-event-time">
              <IcClock size={13} aria-hidden="true" />
              <time dateTime={event.occurredAt}>{formatDate(event.occurredAt)}</time>
            </div>
          </div>
          <span className={`tl-role-badge ${meta.role}`}>{t(`trace.role.${meta.role}`)}</span>
        </div>

        {event.location || event.reference ? (
          <div className="tl-location">
            {event.location ? (
              <>
                <IcMapPin size={14} aria-hidden="true" /> {event.location}
              </>
            ) : null}
            {event.location && event.reference ? <span aria-hidden="true">·</span> : null}
            {event.reference ? (
              <span dir="ltr">{fill(t(referenceKey), { ref: event.reference })}</span>
            ) : null}
          </div>
        ) : null}

        {proofs.length === 1 ? (
          proofs
        ) : (
          // Anything not cleanly recorded is shown open, never tucked away.
          <details
            className="tl-proofs"
            open={
              !recorded ||
              event.ledgers.some((l) => l.onChain && l.onChain !== "verified")
            }
          >
            <summary>
              {fill(t("trace.ledger.records"), { count: proofs.length })}
            </summary>
            {proofs}
          </details>
        )}
      </div>
    </li>
  );
}

function LedgerProof({
  status,
  ledger,
}: {
  status: TraceLedgerStatus;
  ledger: TraceEvent["ledger"];
}) {
  const { t } = useLanguage();

  if (status === "confirmed") {
    return (
      <div className="tl-hash" title={ledger.txHash}>
        <IcLock size={12} className="lock-icon" aria-hidden="true" />
        <span>{t("trace.ledger.confirmed")}</span>
        {ledger.txHash ? (
          <code dir="ltr">{shortenTxHash(ledger.txHash)}</code>
        ) : null}
        {ledger.blockNumber !== undefined ? (
          <span>{fill(t("trace.ledger.block"), { block: ledger.blockNumber })}</span>
        ) : null}
        {ledger.onChain === "verified" ? (
          <span className="trace-onchain trace-onchain--ok">
            <IcBadgeCheck size={12} aria-hidden="true" /> {t("trace.onChain.verified")}
          </span>
        ) : ledger.onChain ? (
          <span className="trace-onchain trace-onchain--bad">
            <IcAlert size={12} aria-hidden="true" />{" "}
            {t(ledger.onChain === "mismatch" ? "trace.onChain.mismatch" : "trace.onChain.notFound")}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`tl-hash trace-ledger--${status}`}>
      {status === "pending" ? (
        <IcHourglass size={12} aria-hidden="true" />
      ) : (
        <IcAlert size={12} aria-hidden="true" />
      )}
      <span>{t(`trace.ledger.${status}`)}</span>
    </div>
  );
}
