"use client";

import { trackCommunityReported } from "@/lib/analytics/events";
import { useState } from "react";
import { useLanguage } from "./LanguageContext";
import { ApiError } from "@/lib/api/contracts";
import {
  REPORT_REASONS,
  type ReportReason,
} from "@/lib/community/community-repository";

export function FeedReport({
  onReport,
}: {
  onReport: (reason: ReportReason, note: string) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  if (status === "sent" || status === "duplicate")
    return <span role="status">{t(`feed.report.${status}`)}</span>;
  if (!open)
    return (
      <button
        className="feed-comments-toggle"
        type="button"
        onClick={() => setOpen(true)}
      >
        {t("feed.report")}
      </button>
    );

  return (
    <form
      className="feed-report"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!reason || busy) return;
        setBusy(true);
        setStatus("");
        try {
          await onReport(reason, note.trim());
          trackCommunityReported({ targetType: "post", reason });
          setStatus("sent");
        } catch (failure) {
          setStatus(
            failure instanceof ApiError && failure.status === 409
              ? "duplicate"
              : "error",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {t("feed.report.reason")}
        <select
          className="input"
          disabled={busy}
          required
          value={reason}
          onChange={(event) =>
            setReason(event.target.value as ReportReason | "")
          }
        >
          <option value="">{t("feed.report.choose")}</option>
          {REPORT_REASONS.map((item) => (
            <option key={item} value={item}>
              {t(`feed.report.${item}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("feed.report.note")}
        <textarea
          className="input"
          maxLength={500}
          rows={2}
          value={note}
          disabled={busy}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      {status === "error" && (
        <p role="alert" className="text-error">
          {t("feed.actionFailed")}
        </p>
      )}
      <div className="feed-actions">
        <button
          type="button"
          className="btn btn-outline"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          {t("feed.composer.cancel")}
        </button>
        <button
          type="submit"
          className="btn btn-outline"
          disabled={!reason || busy}
        >
          {t("feed.report.send")}
        </button>
      </div>
    </form>
  );
}
