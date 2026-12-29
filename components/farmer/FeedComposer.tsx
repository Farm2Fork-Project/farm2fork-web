"use client";

import { useState } from "react";
import { LuImagePlus, LuX } from "react-icons/lu";
import { trackCommunityPostSaved } from "@/lib/analytics/events";
import { useLanguage } from "./LanguageContext";
import {
  MAX_POST_PHOTOS,
  POST_KINDS,
  parseTags,
  type CommunityPost,
  type CommunityRepository,
  type PostKind,
} from "@/lib/community/community-repository";

export function FeedComposer({
  community,
  onPosted,
  editing,
  onCancel,
}: {
  community: CommunityRepository;
  onPosted: (post: CommunityPost) => void;
  editing?: CommunityPost;
  onCancel?: () => void;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(Boolean(editing));
  const [title, setTitle] = useState(editing?.title ?? "");
  const [content, setContent] = useState(editing?.content ?? "");
  const [tags, setTags] = useState(editing?.tags.join(", ") ?? "");
  const [kind, setKind] = useState<PostKind>(editing?.kind ?? "discussion");
  const [photos, setPhotos] = useState<File[]>([]);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const reset = () => {
    setOpen(false);
    setTitle("");
    setContent("");
    setTags("");
    setPhotos([]);
    setKind("discussion");
    setError("");
    onCancel?.();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (posting || !title.trim() || !content.trim()) return;
    const parsed = parseTags(tags);
    if (parsed.length > 5) {
      setError(t("feed.tooManyTags"));
      return;
    }
    if (parsed.some((tag) => !/^[\p{L}\p{N}-]{1,30}$/u.test(tag))) {
      setError(t("feed.invalidTags"));
      return;
    }
    setPosting(true);
    setError("");
    try {
      const input = {
        title: title.trim(),
        content: content.trim(),
        tags: parsed,
        kind,
      };
      const saved = editing
        ? await community.update(editing.id, input)
        : await community.create({ ...input, photos });
      trackCommunityPostSaved({
        isEdit: Boolean(editing),
        kind,
        tagCount: parsed.length,
      });
      onPosted(saved);
      reset();
    } catch {
      setError(t("feed.postFailed"));
    } finally {
      setPosting(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        className="card feed-composer-prompt"
        onClick={() => setOpen(true)}
      >
        {t("feed.composer.placeholder")}
      </button>
    );
  }

  return (
    <form
      className={editing ? "feed-composer" : "card feed-composer"}
      onSubmit={(e) => void submit(e)}
    >
      <h2>{t(editing ? "feed.edit" : "feed.composer.title")}</h2>
      <label>
        {t("feed.type")}
        <select
          className="input"
          disabled={posting}
          value={kind}
          onChange={(event) => setKind(event.target.value as PostKind)}
        >
          {POST_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {t(`feed.kind.${kind}`)}
            </option>
          ))}
        </select>
      </label>
      <input
        className="input"
        required
        maxLength={140}
        placeholder={t("feed.composer.titlePlaceholder")}
        aria-label={t("feed.composer.titlePlaceholder")}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        className="input"
        required
        rows={4}
        maxLength={5000}
        placeholder={t("feed.composer.contentPlaceholder")}
        aria-label={t("feed.composer.contentPlaceholder")}
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <input
        className="input"
        placeholder={t("feed.composer.tagsPlaceholder")}
        aria-label={t("feed.composer.tagsPlaceholder")}
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />
      {!editing && (
        <div className="feed-photos">
          {photos.map((photo, index) => (
            <span
              key={`${photo.name}:${photo.lastModified}:${index}`}
              className="feed-photo-chip"
            >
              {photo.name}
              <button
                type="button"
                aria-label={t("feed.removePhoto")}
                onClick={() =>
                  setPhotos((list) => list.filter((p) => p !== photo))
                }
              >
                <LuX size={12} />
              </button>
            </span>
          ))}
          {photos.length < MAX_POST_PHOTOS ? (
            <label className="btn btn-outline feed-photo-add">
              <LuImagePlus size={16} aria-hidden="true" /> {t("feed.addPhoto")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-label={t("feed.addPhoto")}
                multiple
                disabled={posting}
                onChange={(e) => {
                  const added = Array.from(e.target.files ?? []);
                  if (
                    added.some(
                      (file) =>
                        file.size > 5 * 1024 * 1024 ||
                        !["image/jpeg", "image/png", "image/webp"].includes(
                          file.type,
                        ),
                    )
                  ) {
                    setError(t("feed.invalidPhoto"));
                  } else if (added.length + photos.length > MAX_POST_PHOTOS) {
                    setError(t("feed.tooManyPhotos"));
                  } else {
                    setPhotos((list) => [...list, ...added]);
                    setError("");
                  }
                  e.target.value = "";
                }}
              />
            </label>
          ) : null}
        </div>
      )}
      {error ? (
        <p role="alert" className="text-error">
          {error}
        </p>
      ) : null}
      <div className="feed-actions">
        <button
          type="button"
          className="btn btn-outline"
          disabled={posting}
          onClick={reset}
        >
          {t("feed.composer.cancel")}
        </button>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={posting || !title.trim() || !content.trim()}
        >
          {t(
            posting
              ? "reviews.saving"
              : editing
                ? "feed.saveEdit"
                : "feed.composer.post",
          )}
        </button>
      </div>
    </form>
  );
}
