import { describe, expect, it } from "vitest";
import type { ApiOrder, ApiPayment, ApiShipment } from "../api/contracts";
import {
  journeySteps,
  orderJourney,
  orderTraceJourney,
  productLanes,
} from "./journey";
import { dictionaries } from "../dictionaries";
import type {
  OrderTrace,
  ProductTrace,
  TraceEvent,
  TraceEventType,
} from "./trace-repository";

const events = (types: TraceEventType[], reference = "D1", day = 10): TraceEvent[] =>
  types.map((type, i) => ({
    id: `${reference}-${day}-${i}`,
    type,
    reference,
    occurredAt: `2026-08-${day}T0${i}:00:00.000Z`,
    ledger: { status: "confirmed" },
  }));

const orderTrace = (types: TraceEventType[], status = "processing") =>
  orderTraceJourney({
    order: { id: "o", reference: "R", status, paidAt: "2026-08-09T00:00:00.000Z", items: [] },
    farmer: null,
    events: events(types),
    summary: { totalEvents: 0, confirmedEvents: 0, originVerified: false },
  } as OrderTrace);

const states = (journey: { stops: { state: string }[] }) =>
  journey.stops.map((stop) => stop.state).join(" ");

const A = "shipment_assigned";
const P = "shipment_picked_up";
const T = "shipment_in_transit";
const X = "shipment_issue_reported";
const OK = "shipment_resumed";
const BACK = "shipment_returned";

describe("a paid order's journey", () => {
  it.each<[string, TraceEventType[], string, string, number, string]>([
    ["waits for a transporter", [], "paid", "awaiting_transporter", 0.25, "done done current upcoming upcoming"],
    ["heads to the farm", [A], "processing", "assigned", 0.375, "done done current upcoming upcoming"],
    ["is handed over before pickup", [A, X, "shipment_reassigned"], "processing", "reassigned", 0.375, "done done current upcoming upcoming"],
    ["is picked up", [A, P], "shipped", "picked_up", 0.5, "done done done current upcoming"],
    ["is on the way", [A, P, T], "shipped", "in_transit", 0.75, "done done done done current"],
    ["is held on the road", [A, P, T, X], "shipped", "problem", 0.75, "done done done done problem"],
    ["is held before pickup", [A, X], "processing", "problem", 0.375, "done done problem upcoming upcoming"],
    ["failed under the older event name", [A, P, "shipment_failed"], "shipped", "problem", 0.5, "done done done problem upcoming"],
    ["resumes on the road", [A, P, X, OK], "shipped", "resumed", 0.75, "done done done done current"],
    ["resumes before pickup", [A, X, OK], "processing", "assigned", 0.375, "done done current upcoming upcoming"],
    ["is delivered", [A, P, T, "shipment_delivered"], "delivered", "delivered", 1, "done done done done done"],
    ["is delivered after a problem", [A, P, T, X, OK, "shipment_delivered"], "delivered", "delivered", 1, "done done done done done"],
    ["was delivered but lacks events", [], "delivered", "delivered", 1, "done done done done done"],
    ["was shipped but lacks events", [], "shipped", "picked_up", 0.5, "done done done current upcoming"],
  ])("%s", (_, types, status, phase, position, stops) => {
    const journey = orderTrace(types, status);
    expect(journey.phase).toBe(phase);
    expect(journey.position).toBe(position);
    expect(states(journey)).toBe(stops);
  });
});

describe("a product's journey", () => {
  const lanes = (list: TraceEvent[], status = "active") =>
    productLanes({
      product: { id: "p", status, listedAt: "2026-08-01T00:00:00.000Z" },
      farmer: null,
      events: list,
      summary: {},
    } as unknown as ProductTrace);

  it.each([
    ["active", "listed"],
    ["sold_out", "sold_out"],
    ["inactive", "unlisted"],
  ])("without a sale, %s reads as %s", (status, phase) => {
    expect(lanes([], status).map((lane) => lane.journey.phase)).toEqual([phase]);
  });

  it("goes back to the farm after a return, remembering how far it got", () => {
    const [{ journey }] = lanes(events([A, P, T, X, BACK]));
    expect(journey).toMatchObject({ phase: "returned", position: 0.5, reached: 0.75 });
    expect(states(journey)).toBe("done done done done skipped");
  });

  it("keeps deliveries apart, latest first, and shows a sale awaiting pickup", () => {
    const result = lanes([
      ...events(["payment_confirmed"], "S1", 10),
      ...events([A, P, T, "shipment_delivered"], "D1", 11),
      ...events([A], "D2", 12),
      ...events(["payment_confirmed"], "S2", 12),
      ...events(["payment_confirmed"], "S3", 13),
    ]);
    expect(result.map((lane) => [lane.reference, lane.journey.phase])).toEqual([
      [null, "awaiting_transporter"],
      ["D2", "assigned"],
      ["D1", "delivered"],
    ]);
  });
});

describe("a private order's journey", () => {
  const order = (status: string) =>
    ({ id: "o", status, createdAt: "2026-08-09T00:00:00Z", updatedAt: "2026-08-10T00:00:00Z" }) as ApiOrder;
  const payment = (status: string) =>
    ({ status, paidAt: "2026-08-09T01:00:00Z", updatedAt: "" }) as ApiPayment;
  const shipment = (status: string, extra: Partial<ApiShipment> = {}, seen = [status]) =>
    ({
      status,
      updatedAt: "2026-08-11T00:00:00Z",
      statusHistory: seen.map((s) => ({ status: s, timestamp: "2026-08-11T00:00:00Z" })),
      ...extra,
    }) as ApiShipment;
  const issue = { reason: "r", stage: "in_transit", reportedAt: "", resolvedAt: "x" };
  const road = ["assigned", "picked_up", "in_transit"];

  it.each<[string, ApiOrder, ApiPayment | undefined, ApiShipment | undefined, string, number, number]>([
    ["unpaid", order("pending"), undefined, undefined, "unpaid", 0, 0],
    ["payment failed", order("pending"), payment("failed"), undefined, "payment_failed", 0, 0],
    ["cancelled before paying", order("cancelled"), undefined, undefined, "cancelled", 0, 0],
    ["cancelled, delivery record missing", { ...order("cancelled"), shipmentId: "s" }, undefined, undefined, "returned", 0.5, 0.5],
    ["paid", order("paid"), payment("success"), undefined, "awaiting_transporter", 0.25, 0.25],
    ["assigned", order("processing"), undefined, shipment("assigned"), "assigned", 0.375, 0.375],
    ["reassigned", order("processing"), undefined, shipment("assigned", { assignmentHistory: [{} as never] }), "reassigned", 0.375, 0.375],
    ["on the road", order("shipped"), undefined, shipment("in_transit", {}, road), "in_transit", 0.75, 0.75],
    ["on hold", order("shipped"), undefined, shipment("failed", {}, [...road, "failed"]), "problem", 0.75, 0.75],
    ["resumed", order("shipped"), undefined, shipment("in_transit", { issue }, [...road, "failed", "in_transit"]), "resumed", 0.75, 0.75],
    ["returned", order("cancelled"), payment("success"), shipment("failed", { issue }, [...road, "failed", "failed"]), "returned", 0.5, 0.75],
    ["refunded", order("cancelled"), payment("refunded"), shipment("failed", { issue }, [...road, "failed"]), "refunded", 0.5, 0.75],
    ["delivered", order("delivered"), payment("success"), shipment("delivered", {}, [...road, "delivered"]), "delivered", 1, 1],
  ])("%s", (_, o, p, s, phase, position, reached) => {
    expect(orderJourney(o, p, s)).toMatchObject({ phase, position, reached });
  });
});

it("merges the per-product copies of one delivery step and keeps each proof", () => {
  const [a] = events([P]);
  const steps = journeySteps([
    a,
    { ...a, id: "copy", ledger: { status: "pending" } },
    { ...a, id: "new", type: "something_new" as TraceEventType },
  ]);
  expect(steps).toHaveLength(1);
  expect(steps[0].ledgers.map((ledger) => ledger.status)).toEqual(["confirmed", "pending"]);
});

it("has a heading and an explanation for every phase in both languages", () => {
  const phases = [
    "listed", "sold_out", "unlisted", "unpaid", "payment_failed", "cancelled",
    "awaiting_transporter", "assigned", "reassigned", "picked_up", "in_transit",
    "resumed", "delivered", "problem", "returned", "refunded",
  ];
  for (const language of ["en", "ur"] as const) {
    for (const phase of phases) {
      expect(dictionaries[language][`journey.${phase}`]).toBeTruthy();
      expect(dictionaries[language][`journey.${phase}.desc`]).toBeTruthy();
    }
  }
});
