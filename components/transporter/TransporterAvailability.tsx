"use client";
import { trackTransporterAvailability } from "@/lib/analytics/events";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { ApiTransporterStatus } from "@/lib/api/contracts.ts";
import type { ShipmentRepository } from "@/lib/shipment/shipment-repository.ts";
import { useLanguage } from "./LanguageContext";
import MapPinPicker from "@/components/maps/MapPinPicker";
import ProvinceCityFields from "@/components/maps/ProvinceCityFields";
import { isInPakistan, type GeoPoint } from "@/lib/geo/geo-point.ts";
import { formatPakistanDate } from "@/lib/format";
import { cityTarget } from "@/lib/geo/pakistan-locations.ts";
export function TransporterAvailability({
  repository,
  onRefresh,
  revision,
  renderOffers,
}: {
  repository: Pick<
    ShipmentRepository,
    "getTransporterStatus" | "setAvailability" | "updateLocation"
  >;
  onRefresh: () => Promise<void>;
  revision: number;
  renderOffers?: (status: ApiTransporterStatus | null) => ReactNode;
}) {
  const { t, language } = useLanguage();
  const ur = language === "ur";
  const [status, setStatus] = useState<ApiTransporterStatus | null>(null);
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [pin, setPin] = useState<GeoPoint | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const visibilityEpoch = useRef(0);
  const [gpsError, setGpsError] = useState("");
  const lock = useRef(false);
  const gpsWriting = useRef(false);
  const statusEpoch = useRef(0);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  async function locate() {
    if (lock.current) return;
    lock.current = true;
    statusEpoch.current++;
    const epoch = visibilityEpoch.current;
    setBusy(true);
    setGpsError("");
    try {
      if (!navigator.geolocation) throw new Error(ur ? "براؤزر میں مقام دستیاب نہیں۔ نیچے نقشے پر اپنا علاقہ چنیں۔" : "Browser location is unavailable. Set your area on the map below.");
      const position = await new Promise<GeolocationPosition>((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }));
      if (!alive.current || epoch !== visibilityEpoch.current || document.visibilityState === "hidden") return;
      const location = { lat: position.coords.latitude, lng: position.coords.longitude };
      if (Date.now() - position.timestamp > 60000) throw new Error(ur ? "مقام پرانا ہے۔ GPS دوبارہ آزمائیں۔" : "Location is stale. Try GPS again.");
      setGpsEnabled(true);
      if (status?.online) { await repository.updateLocation(location); const next = await repository.getTransporterStatus(); if (alive.current) setStatus(next); }
      else {
        const next = await repository.setAvailability(true, location);
        trackTransporterAvailability({ online: true, source: "gps" });
        if (alive.current) setStatus(next);
      }
      if (!alive.current) return;
      try { await onRefresh(); } catch { setGpsError(ur ? "مقام محفوظ ہے۔ پیشکشیں تازہ کریں۔" : "Location saved. Refresh to load current offers."); }
    } catch (e) { if (alive.current) setGpsError(e instanceof Error ? e.message : "Location permission denied or GPS unavailable. Allow location in browser settings and retry, or set your area on the map."); }
    finally { lock.current = false; if (alive.current) setBusy(false); }
  }
  useEffect(() => {
    const changed = () => { visibilityEpoch.current++; };
    document.addEventListener('visibilitychange', changed);
    return () => document.removeEventListener('visibilitychange', changed);
  }, []);
  useEffect(() => {
    // Keep sharing during a delivery even when offline for new offers: the
    // farmer and buyer follow the active job on their tracking map.
    if (!(status?.online || status?.activeShipmentId) || !gpsEnabled) return;
    let cancelled = false;
    let running = false;
    const measure = async () => {
      if (cancelled || running || lock.current || document.visibilityState === 'hidden') return;
      running = true; const epoch = visibilityEpoch.current;
      try {
        const position = await new Promise<GeolocationPosition>((resolve,reject) => navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:15000}));
        if (cancelled || !alive.current || lock.current || epoch !== visibilityEpoch.current || document.hidden) return;
        if (Date.now() - position.timestamp > 60000) throw new Error('Location is stale. Retry current GPS location.');
        const update = ++statusEpoch.current;
        gpsWriting.current = true;
        await repository.updateLocation({lat:position.coords.latitude,lng:position.coords.longitude});
        if (cancelled || update !== statusEpoch.current) return;
        const next = await repository.getTransporterStatus();
        if (!cancelled && update === statusEpoch.current) setStatus(next);
        try { await onRefresh(); } catch { setGpsError(ur ? "تبدیلی محفوظ ہے۔ فہرست تازہ کریں۔" : "Change saved. Refresh to update delivery offers."); }
      } catch { if (!cancelled) setGpsError(ur ? 'مقام تازہ نہیں ہو سکا۔ GPS دوبارہ آزمائیں۔' : 'Current GPS could not be refreshed. Retry location before accepting work.'); }
      finally { gpsWriting.current = false; running = false; }
    };
    const resume = () => { if (document.visibilityState !== 'hidden') void measure(); };
    const timer = setInterval(() => void measure(),45000);
    document.addEventListener('visibilitychange', resume);
    return () => { cancelled = true; clearInterval(timer); document.removeEventListener('visibilitychange',resume); };
  }, [status?.online, status?.activeShipmentId, gpsEnabled, repository, onRefresh, ur]);
  useEffect(() => {
    let active = true;
    let pending = false;
    async function load() {
      if (pending || lock.current || gpsWriting.current || document.hidden) return;
      pending = true;
      const epoch = statusEpoch.current;
      try {
        const next = await repository.getTransporterStatus();
        if (active && epoch === statusEpoch.current) setStatus(next);
      } catch {
        if (active && epoch === statusEpoch.current) setError(true);
      } finally {
        pending = false;
      }
    }
    function reloadWhenVisible() {
      if (!document.hidden) void load();
    }
    // A saved map pin expires even when live GPS sharing is off.
    reloadWhenVisible();
    const timer = window.setInterval(reloadWhenVisible, 30_000);
    document.addEventListener("visibilitychange", reloadWhenVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", reloadWhenVisible);
    };
  }, [repository, revision]);
  async function refresh() {
    if (lock.current) return;
    lock.current = true;
    statusEpoch.current++;
    setBusy(true);
    setError(false);
    try {
      setStatus(await repository.getTransporterStatus());
      try { await onRefresh(); } catch { setGpsError(ur ? "تبدیلی محفوظ ہے۔ فہرست تازہ کریں۔" : "Change saved. Refresh to update delivery offers."); }
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function offline() {
    if (lock.current) return;
    lock.current = true;
    statusEpoch.current++;
    setBusy(true);
    setError(false);
    try {
      setStatus(await repository.setAvailability(false));
      trackTransporterAvailability({ online: false, source: "manual" });
      setGpsEnabled(false);
      try { await onRefresh(); } catch { setGpsError(ur ? "تبدیلی محفوظ ہے۔ فہرست تازہ کریں۔" : "Change saved. Refresh to update delivery offers."); }
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !status) return;
    setGpsEnabled(false);
    if (!pin || !isInPakistan(pin)) return;
    const location = pin;
    lock.current = true;
    statusEpoch.current++;
    setBusy(true);
    setError(false);
    try {
      if (status.online) {
        await repository.updateLocation(location);
        setStatus(await repository.getTransporterStatus());
      } else {
        setStatus(await repository.setAvailability(true, location));
        trackTransporterAvailability({ online: true, source: "map_pin" });
      }
      try { await onRefresh(); } catch { setGpsError(ur ? "تبدیلی محفوظ ہے۔ فہرست تازہ کریں۔" : "Change saved. Refresh to update delivery offers."); }
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const ready = Boolean(status?.online && status.locationFresh && !status.activeShipmentId);
  const needsLocation = Boolean(status?.online && !status.locationFresh);
  const statusLabel = !status
    ? t(error ? "dispatch.unavailable" : "dispatch.loading")
    : !status.online
      ? t("dispatch.offline")
      : status.activeShipmentId
        ? t("dispatch.active")
        : t(needsLocation ? "dispatch.locationNeeded" : "dispatch.online");

  return (
    <>
      <form className="checkout-panel dispatch-panel" onSubmit={submit}>
        <div className="dispatch-head">
          <h2>{t("dispatch.title")}</h2>
          <span
            role="status"
            className={`dispatch-status${ready ? " online" : needsLocation ? " dispatch-status-warning" : ""}`}
          >
            {statusLabel}
          </span>
        </div>
        {status ? (
          <ul className="dispatch-facts">
            <li>
              {t(!status.online ? "dispatch.offlineHint" : status.activeShipmentId ? "dispatch.activeHint" : status.locationFresh ? "dispatch.fresh" : "dispatch.stale")}
            </li>
            <li>
              {t("dispatch.radius")}: {status.radiusKm} km
            </li>
            {status.lastLocationAt ? (
              <li>
                {t("dispatch.updated")}:{" "}
                {formatPakistanDate(status.lastLocationAt, language, true)}
              </li>
            ) : null}
          </ul>
        ) : null}
        <button type="button" className="btn btn-primary" disabled={busy || !status} onClick={() => void locate()}>{busy ? (ur ? "مقام تلاش ہو رہا ہے…" : "Checking location…") : (ur ? "موجودہ GPS مقام استعمال کریں" : "Use current GPS location")}</button>
        {gpsError && <p role="alert">{gpsError}</p>}
        <p>{ur ? "مقام صرف کھلے اور نظر آنے والے صفحے پر بھیجا جاتا ہے۔ واپس آنے پر GPS تازہ کریں۔" : "Location is shared only while this page is open and visible. Refresh GPS after returning to this page."}</p>
        <details className="dispatch-map">
          <summary>{ur ? "نقشے پر اپنا علاقہ چنیں" : "Set your area on the map"}</summary>
          <p className="dispatch-help">{t("dispatch.help")}</p>
          <fieldset disabled={busy || !status} style={{ border: 0, padding: 0 }}>
            <ProvinceCityFields
              idPrefix="dispatch"
              province={province}
              city={city}
              onChange={(next) => { setProvince(next.province); setCity(next.city); }}
            />
            <MapPinPicker
              purpose="transporter"
              value={pin}
              onChange={setPin}
              disabled={busy || !status}
              city={cityTarget(province, city)}
            />
            <button className="btn btn-primary" type="submit" disabled={busy || !status || !pin}>
              {t(status?.online ? "dispatch.updateLocation" : "dispatch.goOnline")}
            </button>
          </fieldset>
        </details>
        <div className="dispatch-actions">
          {status?.online ? (
            <button
              className="btn btn-outline"
              type="button"
              disabled={busy || !status}
              onClick={offline}
            >
              {t("dispatch.goOffline")}
            </button>
          ) : null}
          <button
            className="btn btn-outline dispatch-refresh"
            type="button"
            disabled={busy}
            onClick={refresh}
          >
            {t("dispatch.refresh")}
          </button>
        </div>
        {error ? <p role="alert">{t("dispatch.error")}</p> : null}
      </form>
      {renderOffers?.(status)}
    </>
  );
}
