"use client";

import { useState, type CSSProperties } from "react";
import {
  IcAlert,
  IcCard,
  IcCheck,
  IcClose,
  IcHourglass,
  IcPackage,
  IcReceipt,
  IcRefresh,
  IcStore,
  IcTruck,
} from "@/components/icons";
import {
  STOP_POSITION,
  type Journey,
  type JourneyTone,
  type StopId,
} from "@/lib/trace/journey.ts";
import { useLanguage } from "../LanguageContext";

const STOP_ICON: Record<StopId, typeof IcCheck> = {
  start: IcStore,
  paid: IcCard,
  picked_up: IcPackage,
  in_transit: IcTruck,
  delivered: IcCheck,
};

const TONE_ICON: Record<JourneyTone, typeof IcCheck> = {
  waiting: IcHourglass,
  moving: IcTruck,
  done: IcCheck,
  problem: IcAlert,
  ended: IcClose,
};

/** The road's shape. `app/journey.css` places things on it with the same curve. */
const ROAD = Array.from({ length: 41 }, (_, i) => {
  const p = i / 40;
  const x = 10 + 80 * p;
  const y = 74 + 7 * Math.sin(p * Math.PI * 2);
  return `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
}).join("");

/**
 * The journey as a road from the farm to the buyer. The produce drives to where
 * the records say it is and stops there. The first half of the road is farmland,
 * up to the barn at the pickup stop, so unsold and uncollected produce is always
 * drawn on the farm: it only keeps moving while a
 * transporter is moving, halts at a reported problem, and drives back to the
 * farm after a return. The picture is decorative; the heading and the list of
 * stops carry the same information as text.
 */
export default function JourneyRoute({
  journey,
  kind,
  note,
}: {
  journey: Journey;
  kind: "product" | "order";
  note?: string;
}) {
  const { t, language } = useLanguage();
  const [run, setRun] = useState(0);
  const { phase, tone, stops, position, reached, updatedAt } = journey;
  const locale = language === "ur" ? "ur-PK" : "en-PK";
  const day = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  });
  const full = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const stopLabel = (id: StopId) =>
    t(
      id === "start" || id === "paid"
        ? `journey.stop.${id}.${kind}`
        : `journey.stop.${id}`,
    );
  const ToneIcon = TONE_ICON[tone];
  const loaded = position > STOP_POSITION.paid;
  const wentBack = position < reached;

  return (
    <section
      className="jr"
      data-tone={tone}
      data-phase={phase}
      aria-labelledby="journey-now"
    >
      <header className="jr-head">
        <span className="jr-badge" aria-hidden="true">
          <ToneIcon size={24} />
        </span>
        <div className="jr-now">
          <h2 id="journey-now">{t(`journey.${phase}`)}</h2>
          <p>{t(`journey.${phase}.desc`)}</p>
          {updatedAt ? (
            <p className="jr-updated">
              {t("journey.updated").replace(
                "{date}",
                full.format(new Date(updatedAt)),
              )}
            </p>
          ) : null}
          {note ? (
            <p className="jr-note" role="status">
              {note}
            </p>
          ) : null}
        </div>
        {reached > 0 ? (
          <button
            type="button"
            className="btn btn-outline jr-replay"
            onClick={() => setRun((value) => value + 1)}
          >
            <IcRefresh size={16} />
            <span className="jr-replay-label">{t("journey.replay")}</span>
          </button>
        ) : null}
      </header>

      {/* A new key restarts the drive: on replay, or when the state changes. */}
      <div
        key={`${run}:${phase}:${reached}`}
        className="jr-track"
        data-back={wentBack || undefined}
        style={{ "--to": reached, "--end": position } as CSSProperties}
      >
        <div className="jr-scene" aria-hidden="true">
          <Landscape />
          <FieldArt />
          <BarnArt />
          <HomeArt />
          <div
            className={`jr-token ${loaded || wentBack ? "jr-token--truck" : ""}`}
          >
            {loaded || wentBack ? (
              <Truck loaded={reached >= STOP_POSITION.picked_up} />
            ) : (
              <Crate />
            )}
            {tone === "problem" ? (
              <span className="jr-token-alert">
                <IcAlert size={16} />
              </span>
            ) : null}
          </div>
        </div>

        <ol className="jr-stops">
          {stops.map((stop) => {
            const Icon =
              stop.state === "problem"
                ? IcAlert
                : stop.state === "skipped"
                  ? IcClose
                  : stop.id === "start" && kind === "order"
                    ? IcReceipt
                    : STOP_ICON[stop.id];
            return (
              <li
                key={stop.id}
                className="jr-stop"
                data-state={stop.state}
                aria-current={stop.state === "current" ? "step" : undefined}
                style={{ "--at": STOP_POSITION[stop.id] } as CSSProperties}
              >
                <span className="jr-dot" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span className="jr-stop-label">{stopLabel(stop.id)}</span>
                <span className="sr-only">
                  {t(`journey.state.${stop.state}`)}
                </span>
                {stop.at ? (
                  <time className="jr-stop-time" dateTime={stop.at}>
                    {day.format(new Date(stop.at))}
                  </time>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Landscape() {
  return (
    <svg className="jr-land" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path
        className="jr-hill-far"
        d="M0 40C14 22 26 20 40 31S68 44 80 29 96 25 100 27V100H0Z"
      />
      <path
        className="jr-hill-near"
        d="M0 57C16 48 30 50 46 55S78 58 100 49V100H0Z"
      />
      <path className="jr-furrow" d="M0 94C22 90 40 95 58 93S88 89 100 92" />
      <path className="jr-furrow" d="M0 87C10 85 18 87 26 88" />
      <path className="jr-road" d={ROAD} />
      <path className="jr-road-done" d={ROAD} />
      <path className="jr-road-line" d={ROAD} />
    </svg>
  );
}

const artProps = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function FieldArt() {
  return (
    <svg className="jr-art jr-art--field" viewBox="0 0 96 64" {...artProps}>
      <g className="jr-tint">
        <path d="M17 14a11 11 0 0 1 11 11c0 7-5 13-11 13S6 32 6 25a11 11 0 0 1 11-11Z" />
      </g>
      <path d="M16 13a11 11 0 0 1 11 11c0 7-5 13-11 13S5 31 5 24a11 11 0 0 1 11-11ZM16 26v34" />
      <path d="M5 60h86" />
      {[42, 58, 74, 88].map((x) => (
        <path
          key={x}
          d={`M${x} 60V46m0 6c4 0 6-2 6-7-4 0-6 2-6 7Zm0 4c-4 0-6-2-6-7 4 0 6 2 6 7Z`}
        />
      ))}
    </svg>
  );
}

function BarnArt() {
  return (
    <svg className="jr-art jr-art--barn" viewBox="0 0 72 64" {...artProps}>
      <g className="jr-tint">
        <path d="M9 31 16 18 31 11 46 18 53 31V61H9Z" />
      </g>
      <path d="M8 30 15 17 30 10 45 17 52 30V60H8Z" />
      <path d="M8 30h44M23 60V42h14v18M23 42l14 18M37 42 23 60M26 21h8v5h-8Z" />
      <path d="M52 60h18M58 60V48m8 12V48M54 51h16" />
    </svg>
  );
}

function HomeArt() {
  return (
    <svg className="jr-art jr-art--home" viewBox="0 0 96 64" {...artProps}>
      <g className="jr-tint">
        <path d="M41 32 63 14l22 18v29H41Z" />
        <path d="M11 27h22v34H11Z" />
      </g>
      <path d="M36 34 62 12l26 22M42 30v30h40V30M56 60V44h12v16M56 34h12" />
      <path d="M10 60V26h22v34M16 33h3M23 33h3M16 41h3M23 41h3M16 49h3M23 49h3" />
    </svg>
  );
}

function Crate() {
  return (
    <svg viewBox="0 0 64 44" {...artProps} strokeWidth={2}>
      <path className="jr-solid" d="M14 20h36v22H14Z" />
      <path d="M14 20h36v22H14ZM14 31h36" />
      <path
        className="jr-leaf"
        d="M24 20c-3-6 0-12 6-14 2 6 0 11-6 14ZM38 20c-1-6 3-10 9-11 0 6-3 10-9 11Z"
      />
    </svg>
  );
}

/** Produce shows on the truck only once it has been collected. */
function Truck({ loaded }: { loaded: boolean }) {
  return (
    <svg viewBox="0 0 64 44" {...artProps} strokeWidth={2}>
      <g className="jr-body">
        {loaded ? (
          <path
            className="jr-leaf"
            d="M12 12c-2-4 0-8 4-10 2 4 0 8-4 10ZM22 12c-1-4 2-8 7-8 0 5-3 8-7 8Z"
          />
        ) : null}
        <path className="jr-solid" d="M4 12h34v24H4ZM38 18h11l9 9v9H38Z" />
        <path d="M4 12h34v24H4ZM38 18h11l9 9v9H38ZM43 23h5l4 4h-9ZM4 20h34M4 28h34" />
      </g>
      {[16, 48].map((x) => (
        <g
          key={x}
          className="jr-wheel"
          style={{ transformOrigin: `${x}px 37px` }}
        >
          <circle className="jr-solid" cx={x} cy={37} r={5.5} />
          <path d={`M${x - 2.5} 37h5M${x} 34.500v5`} />
        </g>
      ))}
    </svg>
  );
}
