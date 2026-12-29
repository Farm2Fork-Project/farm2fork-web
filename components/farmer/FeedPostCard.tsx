"use client";

import {
  trackCommunityCommentAdded,
  trackCommunityPostLiked,
} from "@/lib/analytics/events";
import { useRef, useState } from "react";
import { LuHeart, LuMessageCircle, LuTrash2 } from "react-icons/lu";
import { InlineConfirm } from "@/components/ui/InlineConfirm";
import type {
  CommunityAuthor,
  CommunityComment,
  CommunityPost,
  CommunityRepository,
} from "@/lib/community/community-repository";
import { FeedComposer } from "./FeedComposer";
import { FeedReport } from "./FeedReport";
import { useLanguage } from "./LanguageContext";

export function FeedPostCard({
  post,
  community,
  date,
  canRemove,
  onTag,
  onAuthor,
  onUpdated,
  onRemoved,
  currentUserId,
}: {
  post: CommunityPost;
  community: CommunityRepository;
  date: Intl.DateTimeFormat;
  canRemove: boolean;
  currentUserId: string;
  onAuthor: (author: CommunityAuthor) => void;
  onUpdated: (post: CommunityPost) => void;
  onTag: (tag: string) => void;
  onRemoved: () => void;
}) {
  const { t } = useLanguage();
  const [comments, setComments] = useState<CommunityComment[] | null>(null);
  const [count, setCount] = useState(post.commentCount);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommunityComment>();
  const [editing, setEditing] = useState(false);
  const [liked, setLiked] = useState<{
    likeCount: number;
    likedByMe: boolean;
  } | null>(null);
  const [likeBusy, setLikeBusy] = useState(false);
  const likeState = liked ?? {
    likeCount: post.likeCount ?? 0,
    likedByMe: post.likedByMe ?? false,
  };
  const toggleLike = async () => {
    if (likeBusy) return;
    setLikeBusy(true);
    setActionError("");
    try {
      const nextLike = await community.setLike(post.id, !likeState.likedByMe);
      trackCommunityPostLiked({ postId: post.id, liked: nextLike.likedByMe });
      setLiked(nextLike);
    } catch {
      setActionError(t("feed.actionFailed"));
    } finally {
      setLikeBusy(false);
    }
  };
  const [busy, setBusy] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [commentsError, setCommentsError] = useState("");
  const commentInput = useRef<HTMLInputElement>(null);
  const commentRequest = useRef(0);
  const busyRef = useRef(false);
  const loadComments = async () => {
    const request = ++commentRequest.current;
    setCommentsLoading(true);
    setCommentsError("");
    try {
      const list = await community.comments(post.id);
      if (request === commentRequest.current) setComments(list);
    } catch {
      if (request === commentRequest.current)
        setCommentsError(t("feed.actionFailed"));
    } finally {
      if (request === commentRequest.current) setCommentsLoading(false);
    }
  };

  const toggleComments = () => {
    setCommentsOpen((open) => !open);
    if (!commentsOpen && !comments) void loadComments();
  };

  const addComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || !comments || commentsLoading || busyRef.current)
      return;
    busyRef.current = true;
    setActionError("");
    setBusy(true);
    try {
      const comment = await community.addComment(
        post.id,
        draft.trim(),
        replyTo?.id,
      );
      trackCommunityCommentAdded(post.id);
      setComments((list) => [...(list ?? []), comment]);
      setCount((n) => n + 1);
      setDraft("");
      setReplyTo(undefined);
    } catch {
      setActionError(t("feed.actionFailed"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      await community.remove(post.id);
      onRemoved();
    } catch {
      setActionError(t("feed.actionFailed"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const removeComment = async (id: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setActionError("");
    try {
      await community.removeComment(post.id, id);
      setComments((list) =>
        (list ?? []).filter((comment) => comment.id !== id),
      );
      setCount((count) => Math.max(0, count - 1));
      if (replyTo?.id === id) setReplyTo(undefined);
    } catch {
      setActionError(t("feed.actionFailed"));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const role = post.author.role;
  const roleLabel = ["farmer", "buyer", "transporter"].includes(role)
    ? t(`signupRole.${role}Role`)
    : "";
  const commentAuthors = new Map(
    (comments ?? []).map((comment) => [comment.id, comment.author.name]),
  );

  return (
    <article className="card feed-post">
      <header className="feed-post-head">
        <span className="feed-avatar" aria-hidden="true">
          {post.author.name.charAt(0).toUpperCase()}
        </span>
        <div>
          <button
            type="button"
            className="feed-author"
            onClick={() => onAuthor(post.author)}
          >
            {post.author.name}
          </button>
          <span className="text-muted">
            {[
              roleLabel,
              post.author.city,
              date.format(new Date(post.createdAt)),
              post.editedAt ? t("feed.edited") : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
        <span className="feed-kind">
          {t(`feed.kind.${post.kind ?? "discussion"}`)}
        </span>
      </header>
      {editing ? (
        <FeedComposer
          community={community}
          editing={post}
          onCancel={() => setEditing(false)}
          onPosted={onUpdated}
        />
      ) : (
        <>
          <h2>{post.title}</h2>
          <p className="feed-post-body">{post.content}</p>
          {post.images.length ? (
            <div className="feed-post-photos">
              {post.images.map((src) => (
                // User photos from Cloudinary or the API; not optimisable by next/image.
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" loading="lazy" />
              ))}
            </div>
          ) : null}
          {post.tags.length ? (
            <div className="feed-post-tags">
              {post.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="badge badge-soft-blue"
                  onClick={() => onTag(tag)}
                >
                  #{tag}
                </button>
              ))}
            </div>
          ) : null}
          <div className="feed-post-actions">
            <button
              className="feed-comments-toggle"
              type="button"
              aria-pressed={likeState.likedByMe}
              disabled={likeBusy}
              onClick={() => void toggleLike()}
            >
              <LuHeart
                size={17}
                fill={likeState.likedByMe ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {t(
                likeState.likeCount === 1 ? "feed.like" : "feed.likes",
              ).replace("{count}", String(likeState.likeCount))}
            </button>
            <button
              type="button"
              className="feed-comments-toggle"
              onClick={toggleComments}
              aria-expanded={commentsOpen}
            >
              <LuMessageCircle size={17} aria-hidden="true" />
              {t(
                count === 1
                  ? "feed.post.oneComment"
                  : "feed.post.commentsCount",
              ).replace("{count}", String(count))}
            </button>
            {canRemove ? (
              <>
                <button
                  type="button"
                  className="feed-comments-toggle"
                  onClick={() => setEditing(true)}
                  disabled={busy}
                >
                  {t("feed.edit")}
                </button>
                <InlineConfirm
                  label={t("feed.remove")}
                  prompt={t("feed.removeConfirm")}
                  confirmLabel={t("feed.remove")}
                  onConfirm={remove}
                  busy={busy}
                  triggerClassName="topbar-icon-btn"
                  icon={<LuTrash2 size={16} />}
                  iconOnly
                />
              </>
            ) : (
              <FeedReport
                onReport={(reason, note) =>
                  community.report(post.id, reason, note)
                }
              />
            )}
          </div>
        </>
      )}
      {actionError ? <p role="alert">{actionError}</p> : null}
      {commentsOpen && !editing ? (
        <div className="feed-comments">
          {commentsLoading ? <p role="status">{t("feed.loading")}</p> : null}
          {commentsError ? (
            <div>
              <p role="alert">{commentsError}</p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => void loadComments()}
              >
                {t("feed.retry")}
              </button>
            </div>
          ) : null}
          {comments?.length === 0 && !commentsLoading && (
            <p className="text-muted">{t("farmer.feed.noComments")}</p>
          )}
          {(comments ?? []).map((c) => (
            <div
              key={c.id}
              className={
                c.parentCommentId
                  ? "feed-comment feed-comment-reply"
                  : "feed-comment"
              }
            >
              <strong>{c.author.name}</strong>
              {c.parentCommentId && (
                <span className="feed-reply-context">
                  {t("feed.replyTo").replace(
                    "{name}",
                    commentAuthors.get(c.parentCommentId) ??
                      t("feed.removedComment"),
                  )}
                </span>
              )}
              <p>{c.content}</p>
              <div className="feed-post-actions">
                <button
                  type="button"
                  className="feed-comments-toggle"
                  onClick={() => {
                    setReplyTo(c);
                    commentInput.current?.focus();
                  }}
                >
                  {t("feed.reply")}
                </button>
                {c.author.id === currentUserId ? (
                  <InlineConfirm
                    label={t("feed.removeComment")}
                    prompt={t("feed.removeCommentConfirm")}
                    confirmLabel={t("feed.removeComment")}
                    onConfirm={() => removeComment(c.id)}
                    busy={busy}
                  />
                ) : (
                  <FeedReport
                    onReport={(reason, note) =>
                      community.report(post.id, reason, note, c.id)
                    }
                  />
                )}
              </div>
            </div>
          ))}
          {replyTo && (
            <div className="feed-topic-row">
              <span>
                {t("feed.replyTo").replace("{name}", replyTo.author.name)}
              </span>
              <button
                type="button"
                className="feed-comments-toggle"
                onClick={() => setReplyTo(undefined)}
              >
                {t("feed.cancelReply")}
              </button>
            </div>
          )}
          <form
            className="feed-comment-form"
            onSubmit={(e) => void addComment(e)}
          >
            <input
              className="input"
              maxLength={2000}
              ref={commentInput}
              disabled={!comments || commentsLoading || busy}
              placeholder={t("feed.post.writeComment")}
              aria-label={t("feed.post.writeComment")}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={!comments || commentsLoading || busy || !draft.trim()}
            >
              {t("feed.post.comment")}
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
