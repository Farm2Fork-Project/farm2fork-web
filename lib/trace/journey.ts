import type { ApiOrder, ApiPayment, ApiShipment } from "../api/contracts.ts";
import type {
  OrderTrace,
  ProductTrace,
  TraceEvent,
  TraceEventType,
} from "./trace-repository.ts";

/**
 * One picture of where produce (or an order) is, derived only from what the
 * server recorded. The Flutter app has the same model in
 * `lib/features/traceability/data/models/journey.dart`; keep them in step.
 */
export type JourneyPhase =
  // Before a sale
  | "listed"
  | "sold_out"
  | "unlisted"
  // Before a payment settles (private order pages only)
  | "unpaid"
  | "payment_failed"
  | "cancelled"
  // Paid
  | "awaiting_transporter"
  | "assigned"
  | "reassigned"
  | "picked_up"
  | "in_transit"
  | "resumed"
  | "delivered"
  | "problem"
  | "returned"
  | "refunded";

export type JourneyTone = "waiting" | "moving" | "done" | "problem" | "ended";
export type StopId =
  "start" | "paid" | "picked_up" | "in_transit" | "delivered";
export type StopState = "done" | "current" | "upcoming" | "problem" | "skipped";
export type JourneyStop = { id: StopId; state: StopState; at?: string };

export interface Journey {
  phase: JourneyPhase;
  tone: JourneyTone;
  stops: JourneyStop[];
  /**
   * Where the produce is now, from 0 to 1 (the buyer). Up to 0.5, the pickup
   * point, it is still on the farm.
   */
  position: number;
  /** The furthest it got. Differs from `position` only after a return. */
  reached: number;
  /** When the latest recorded step happened. */
  updatedAt?: string;
}

export type DeliveryLane = {
  /** Public delivery reference, or null for a sale still awaiting pickup. */
  reference: string | null;
  journey: Journey;
};

export const STOP_POSITION: Record<StopId, number> = {
  start: 0,
  paid: 0.25,
  picked_up: 0.5,
  in_transit: 0.75,
  delivered: 1,
};
const STOP_IDS = Object.keys(STOP_POSITION) as StopId[];
/** The transporter is on the way to the farm: between "paid" and "picked up". */
const TO_FARM = 0.375;

const TONE: Record<JourneyPhase, JourneyTone> = {
  listed: "waiting",
  sold_out: "ended",
  unlisted: "ended",
  unpaid: "waiting",
  payment_failed: "problem",
  cancelled: "ended",
  awaiting_transporter: "waiting",
  assigned: "moving",
  reassigned: "moving",
  picked_up: "waiting",
  in_transit: "moving",
  resumed: "moving",
  delivered: "done",
  problem: "problem",
  returned: "ended",
  refunded: "ended",
};

type Times = Partial<Record<StopId, string>>;

function build(
  phase: JourneyPhase,
  reached: number,
  times: Times,
  updatedAt?: string,
): Journey {
  const tone = TONE[phase];
  const open = STOP_IDS.find((id) => STOP_POSITION[id] > reached);
  return {
    phase,
    tone,
    reached,
    position:
      phase === "returned" || phase === "refunded"
        ? Math.min(reached, STOP_POSITION.picked_up)
        : reached,
    updatedAt,
    stops: STOP_IDS.map((id) => {
      if (STOP_POSITION[id] <= reached) {
        return { id, state: "done", at: times[id] };
      }
      if (tone === "ended") return { id, state: "skipped" };
      if (id !== open) return { id, state: "upcoming" };
      return { id, state: tone === "problem" ? "problem" : "current" };
    }),
  };
}

/** Replays one delivery's events in order; the last one decides the phase. */
function foldDelivery(events: TraceEvent[], times: Times): Journey {
  let phase: JourneyPhase = "awaiting_transporter";
  let reached = STOP_POSITION.paid;
  const at: Times = { ...times };
  let updatedAt = times.paid ?? times.start;

  for (const event of events) {
    switch (event.type) {
      case "shipment_assigned":
        phase = "assigned";
        reached = TO_FARM;
        break;
      case "shipment_reassigned":
        phase = "reassigned";
        reached = TO_FARM;
        break;
      case "shipment_picked_up":
        phase = "picked_up";
        reached = STOP_POSITION.picked_up;
        at.picked_up = event.occurredAt;
        break;
      case "shipment_in_transit":
        phase = "in_transit";
        reached = STOP_POSITION.in_transit;
        at.in_transit = event.occurredAt;
        break;
      case "shipment_delivered":
        phase = "delivered";
        reached = STOP_POSITION.delivered;
        at.delivered = event.occurredAt;
        break;
      case "shipment_issue_reported":
      case "shipment_failed":
        phase = "problem";
        break;
      case "shipment_resumed":
        // The transporter carries on from wherever the produce was held.
        phase = reached >= STOP_POSITION.picked_up ? "resumed" : "assigned";
        reached =
          reached >= STOP_POSITION.picked_up
            ? STOP_POSITION.in_transit
            : TO_FARM;
        break;
      case "shipment_returned":
        phase = "returned";
        break;
      default:
        continue;
    }
    updatedAt = event.occurredAt;
  }
  return build(phase, reached, at, updatedAt);
}

const isDeliveryEvent = (event: TraceEvent) =>
  event.type.startsWith("shipment_");

/**
 * A listing can be sold many times, so its journey is one lane per delivery,
 * latest activity first. Sales and deliveries are not linked publicly, but
 * every sale gets exactly one delivery, so spare sales are still waiting.
 */
export function productLanes(trace: ProductTrace): DeliveryLane[] {
  const start = trace.product.listedAt;
  const byReference = new Map<string, TraceEvent[]>();
  for (const event of trace.events.filter(isDeliveryEvent)) {
    const key = event.reference ?? "";
    byReference.set(key, [...(byReference.get(key) ?? []), event]);
  }
  const sales = trace.events.filter(
    (event) => event.type === "payment_confirmed",
  );
  // With one sale and one delivery there is no doubt they belong together.
  const paid =
    sales.length === 1 && byReference.size === 1
      ? sales[0].occurredAt
      : undefined;
  const lanes: DeliveryLane[] = [...byReference].map(([reference, events]) => ({
    reference,
    journey: foldDelivery(events, { start, paid }),
  }));

  if (sales.length > lanes.length) {
    lanes.push({
      reference: null,
      journey: foldDelivery([], { start, paid: sales.at(-1)?.occurredAt }),
    });
  }
  if (lanes.length === 0) {
    const phase =
      trace.product.status === "sold_out"
        ? "sold_out"
        : trace.product.status === "inactive"
          ? "unlisted"
          : "listed";
    return [{ reference: null, journey: build(phase, 0, { start }, start) }];
  }
  return lanes.sort((a, b) =>
    (b.journey.updatedAt ?? "").localeCompare(a.journey.updatedAt ?? ""),
  );
}

/** The public journey of one paid order. */
export function orderTraceJourney(trace: OrderTrace): Journey {
  // The public record has no order date, only when it was paid.
  const times: Times = { paid: trace.order.paidAt };
  return trustOrderStatus(
    foldDelivery(trace.events.filter(isDeliveryEvent), times),
    trace.order.status,
  );
}

/** Older orders can lack ledger events; the order's own status fills the gap. */
function trustOrderStatus(journey: Journey, status: string): Journey {
  const times = Object.fromEntries(
    journey.stops.map((stop) => [stop.id, stop.at]),
  ) as Times;
  if (status === "delivered" && journey.phase !== "delivered") {
    return build("delivered", 1, times, journey.updatedAt);
  }
  if (journey.phase !== "awaiting_transporter") return journey;
  if (status === "shipped") {
    return build(
      "picked_up",
      STOP_POSITION.picked_up,
      times,
      journey.updatedAt,
    );
  }
  if (status === "processing") {
    return build("assigned", TO_FARM, times, journey.updatedAt);
  }
  return journey;
}

/** The private view of an order, which also covers unpaid and cancelled ones. */
export function orderJourney(
  order: ApiOrder,
  payment?: ApiPayment,
  shipment?: ApiShipment,
): Journey {
  const times: Times = { start: order.createdAt, paid: payment?.paidAt };
  if (order.status === "pending") {
    return payment?.status === "failed"
      ? build("payment_failed", 0, times, payment.failedAt ?? order.updatedAt)
      : build("unpaid", 0, times, order.createdAt);
  }
  if (!shipment) {
    if (payment?.status === "refunded") {
      return build("refunded", 0.25, times, payment.refundedAt);
    }
    if (order.status === "cancelled") {
      // An order that already had a delivery can only be cancelled by a return.
      return order.shipmentId
        ? build("returned", STOP_POSITION.picked_up, times, order.updatedAt)
        : build("cancelled", 0, times, order.updatedAt);
    }
    return trustOrderStatus(
      build("awaiting_transporter", 0.25, times, order.updatedAt),
      order.status,
    );
  }

  const when = (status: string) =>
    shipment.statusHistory.find((entry) => entry.status === status)?.timestamp;
  times.picked_up = when("picked_up");
  times.in_transit = when("in_transit");
  times.delivered = shipment.actualDelivery ?? when("delivered");
  const reached = times.delivered
    ? 1
    : times.in_transit
      ? STOP_POSITION.in_transit
      : times.picked_up
        ? STOP_POSITION.picked_up
        : TO_FARM;
  const updatedAt =
    shipment.statusHistory.at(-1)?.timestamp ?? shipment.updatedAt;

  if (order.status === "delivered" || shipment.status === "delivered") {
    return build("delivered", 1, times, updatedAt);
  }
  if (payment?.status === "refunded") {
    return build("refunded", reached, times, payment.refundedAt ?? updatedAt);
  }
  if (order.status === "cancelled")
    return build("returned", reached, times, updatedAt);
  switch (shipment.status) {
    case "failed":
      return build("problem", reached, times, updatedAt);
    case "in_transit":
      return build(
        shipment.issue?.resolvedAt ? "resumed" : "in_transit",
        STOP_POSITION.in_transit,
        times,
        updatedAt,
      );
    case "picked_up":
      return build("picked_up", reached, times, updatedAt);
    default:
      return build(
        shipment.assignmentHistory?.length ? "reassigned" : "assigned",
        TO_FARM,
        times,
        updatedAt,
      );
  }
}

export type JourneyStep = TraceEvent & { ledgers: TraceEvent["ledger"][] };

const KNOWN_TYPES: ReadonlySet<TraceEventType> = new Set<TraceEventType>([
  "listed",
  "payment_confirmed",
  "shipment_assigned",
  "shipment_picked_up",
  "shipment_in_transit",
  "shipment_delivered",
  "shipment_failed",
  "shipment_issue_reported",
  "shipment_reassigned",
  "shipment_resumed",
  "shipment_returned",
]);

/**
 * The ledger keeps one record per product, so an order with three products
 * records each delivery step three times. Those become one step that keeps
 * every proof. Event types this client doesn't know yet are left out.
 */
export function journeySteps(events: TraceEvent[]): JourneyStep[] {
  const steps = new Map<string, JourneyStep>();
  for (const event of events) {
    if (!KNOWN_TYPES.has(event.type)) continue;
    const key = isDeliveryEvent(event)
      ? `${event.type}|${event.reference}|${event.occurredAt}`
      : event.id;
    const existing = steps.get(key);
    if (existing) existing.ledgers.push(event.ledger);
    else steps.set(key, { ...event, ledgers: [event.ledger] });
  }
  return [...steps.values()];
}
