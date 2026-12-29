"use client";

import { useEffect, useState } from "react";
import { LuStar } from "react-icons/lu";
import { trackReviewSubmitted } from "@/lib/analytics/events";
import { useLanguage } from "@/components/LanguageContext";
import { ApiError } from "@/lib/api/contracts";
import { ReviewRepository, type Review } from "@/lib/reviews/review-repository";

export function useBuyerReviews(enabled: boolean) {
  const [repository] = useState(() => new ReviewRepository());
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    attempt: number;
    reviews: Map<string, Review> | null;
  }>();
  const current = result?.attempt === attempt ? result.reviews : undefined;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    repository.mine(controller.signal).then(
      (reviews) => {
        if (!controller.signal.aborted) {
          setResult({
            attempt,
            reviews: new Map(reviews.map((review) => [review.orderId, review])),
          });
        }
      },
      () => {
        if (!controller.signal.aborted) setResult({ attempt, reviews: null });
      },
    );
    return () => controller.abort();
  }, [enabled, repository, attempt]);

  return {
    repository,
    reviews: current,
    reload: () => setAttempt((value) => value + 1),
    save: (review: Review) =>
      setResult((previous) => ({
        attempt,
        reviews: new Map(previous?.reviews).set(review.orderId, review),
      })),
  };
}

export function OrderReview({
  orderId,
  model,
}: {
  orderId: string;
  model: ReturnType<typeof useBuyerReviews>;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const review = model.reviews?.get(orderId);

  if (review || duplicate)
    return (
      <div className="order-review" role="status">
        <strong>{t("reviews.submitted")}</strong>
        {review && <Stars rating={review.rating} />}
        {review?.comment && <p>{review.comment}</p>}
        {review?.farmerReply && (
          <blockquote>
            {t("reviews.replyLabel")}
            <p>{review.farmerReply}</p>
          </blockquote>
        )}
      </div>
    );

  if (model.reviews === undefined)
    return <p role="status">{t("reviews.loading")}</p>;
  if (model.reviews === null)
    return (
      <div className="order-review" role="alert">
        <p>{t("reviews.loadFailed")}</p>
        <button
          className="btn btn-outline"
          type="button"
          onClick={model.reload}
        >
          {t("feed.retry")}
        </button>
      </div>
    );

  if (!open)
    return (
      <button
        type="button"
        className="btn btn-outline review-start"
        onClick={() => setOpen(true)}
      >
        <LuStar aria-hidden="true" /> {t("reviews.rate")}
      </button>
    );

  return (
    <form
      className="order-review"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!rating || busy) return;
        setBusy(true);
        setError("");
        try {
          model.save(
            await model.repository.create(orderId, rating, comment.trim()),
          );
          trackReviewSubmitted({
            orderId,
            rating,
            hasComment: Boolean(comment.trim()),
          });
        } catch (failure) {
          if (failure instanceof ApiError && failure.status === 409) {
            setDuplicate(true);
          } else {
            setError(t("reviews.submitFailed"));
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset className="rating-options" disabled={busy}>
        <legend>{t("reviews.rate")}</legend>
        <div>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value}>
              <input
                className="sr-only"
                type="radio"
                name={`rating-${orderId}`}
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                aria-label={t("reviews.rating").replace(
                  "{rating}",
                  String(value),
                )}
              />
              <LuStar
                size={23}
                fill={value <= rating ? "currentColor" : "none"}
                aria-hidden="true"
              />
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        {t("reviews.comment")}
        <textarea
          className="input"
          rows={3}
          maxLength={1000}
          value={comment}
          disabled={busy}
          onChange={(event) => setComment(event.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-error">
          {error}
        </p>
      )}
      <div className="feed-actions">
        <button
          className="btn btn-outline"
          type="button"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          {t("feed.composer.cancel")}
        </button>
        <button
          className="btn btn-primary"
          type="submit"
          disabled={busy || !rating}
        >
          {busy ? t("reviews.saving") : t("reviews.submit")}
        </button>
      </div>
    </form>
  );
}

export function Stars({ rating }: { rating: number }) {
  const { t } = useLanguage();
  return (
    <span
      className="review-stars"
      aria-label={t("reviews.rating").replace("{rating}", String(rating))}
      role="img"
    >
      {[1, 2, 3, 4, 5].map((value) => (
        <LuStar
          key={value}
          size={16}
          fill={value <= Math.round(rating) ? "currentColor" : "none"}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}
