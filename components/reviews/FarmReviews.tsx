"use client";

import { useEffect, useState } from "react";
import { trackReviewReplied } from "@/lib/analytics/events";
import { useLanguage } from "@/components/LanguageContext";
import { ApiError } from "@/lib/api/contracts";
import {
  ReviewRepository,
  type Review,
  type ReviewPage,
} from "@/lib/reviews/review-repository";
import { Stars } from "./OrderReview";

export function FarmReviews({
  farmerId,
  manage = false,
}: {
  farmerId: string;
  manage?: boolean;
}) {
  const { t, language } = useLanguage();
  const [repository] = useState(() => new ReviewRepository());
  const [query, setQuery] = useState({ page: 1, attempt: 0 });
  const [result, setResult] = useState<{
    query: typeof query;
    data: ReviewPage | null;
  }>();
  const data = result?.query === query ? result.data : undefined;
  const date = new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium",
  });
  const reload = () =>
    setQuery((value) => ({ ...value, attempt: value.attempt + 1 }));

  useEffect(() => {
    let active = true;
    repository.forFarmer(farmerId, query.page).then(
      (data) => {
        if (active) setResult({ query, data });
      },
      () => {
        if (active) setResult({ query, data: null });
      },
    );
    return () => {
      active = false;
    };
  }, [repository, farmerId, query]);

  const heading = manage ? t("reviews.manage") : t("reviews.title");
  return (
    <section className="card farm-reviews" aria-label={heading}>
      {manage ? <h1>{heading}</h1> : <h2>{heading}</h2>}
      {data === undefined ? (
        <p role="status">{t("reviews.loading")}</p>
      ) : data === null ? (
        <div role="alert">
          <p>{t("reviews.loadFailed")}</p>
          <button type="button" className="btn btn-outline" onClick={reload}>
            {t("feed.retry")}
          </button>
        </div>
      ) : data.summary.count === 0 ? (
        <p>{t("reviews.empty")}</p>
      ) : (
        <>
          <p className="review-summary">
            <strong>
              {data.summary.average.toLocaleString(
                language === "ur" ? "ur-PK" : "en-PK",
                { minimumFractionDigits: 1 },
              )}
            </strong>
            <Stars rating={data.summary.average} />
            <span>
              {t("reviews.count").replace(
                "{count}",
                String(data.summary.count),
              )}
            </span>
          </p>
          {data.data.map((review) => (
            <article key={review.id} className="farm-review">
              <header>
                <strong>{review.buyerName}</strong>
                <time dateTime={review.createdAt}>
                  {date.format(new Date(review.createdAt))}
                </time>
              </header>
              <Stars rating={review.rating} />
              {review.productNames.length > 0 && (
                <p className="text-muted">{review.productNames.join(" · ")}</p>
              )}
              {review.comment && <p>{review.comment}</p>}
              {review.farmerReply ? (
                <blockquote>
                  <strong>{t("reviews.replyLabel")}</strong>
                  <p>{review.farmerReply}</p>
                </blockquote>
              ) : manage ? (
                <ReviewReply
                  onReply={(reply) => repository.reply(review.id, reply)}
                  onSaved={(updated) =>
                    setResult((current) => {
                      if (current?.query !== query || !current.data)
                        return current;
                      return {
                        query,
                        data: {
                          ...current.data,
                          data: current.data.data.map((item) =>
                            item.id === updated.id ? updated : item,
                          ),
                        },
                      };
                    })
                  }
                  onConflict={reload}
                />
              ) : null}
            </article>
          ))}
          <div className="feed-actions">
            {query.page > 1 && (
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => setQuery({ page: query.page - 1, attempt: 0 })}
              >
                {t("feed.previous")}
              </button>
            )}
            {query.page * data.limit < data.total && (
              <button
                className="btn btn-outline"
                type="button"
                onClick={() => setQuery({ page: query.page + 1, attempt: 0 })}
              >
                {t("feed.next")}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function ReviewReply({
  onReply,
  onSaved,
  onConflict,
}: {
  onReply: (reply: string) => Promise<Review>;
  onSaved: (review: Review) => void;
  onConflict: () => void;
}) {
  const { t } = useLanguage();
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <form
      className="review-reply"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!reply.trim() || busy) return;
        setError(false);
        setBusy(true);
        try {
          const saved = await onReply(reply.trim());
          trackReviewReplied(saved.id);
          onSaved(saved);
        } catch (failure) {
          if (failure instanceof ApiError && failure.status === 409)
            onConflict();
          else setError(true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {t("reviews.reply")}
        <textarea
          className="input"
          rows={2}
          maxLength={1000}
          value={reply}
          disabled={busy}
          onChange={(event) => setReply(event.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-error">
          {t("reviews.submitFailed")}
        </p>
      )}
      <button
        type="submit"
        className="btn btn-outline"
        disabled={!reply.trim() || busy}
      >
        {busy ? t("reviews.saving") : t("reviews.sendReply")}
      </button>
    </form>
  );
}
