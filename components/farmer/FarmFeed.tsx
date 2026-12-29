"use client";

import { useEffect, useMemo, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { FeedComposer } from "./FeedComposer";
import { FeedPostCard } from "./FeedPostCard";
import { useLanguage } from "./LanguageContext";
import {
  CommunityRepository,
  POST_KINDS,
  type CommunityAuthor,
  type FeedPage,
  type FeedQuery,
  type MemberProfile,
  type PostKind,
  type CommunityPost,
} from "@/lib/community/community-repository.ts";

const defaultQuery: FeedQuery = { sort: "new", page: 1 };

export default function FarmFeed({
  repository,
  currentUserId,
}: {
  repository?: CommunityRepository;
  currentUserId: string;
}) {
  const { t, language } = useLanguage();
  const community = useMemo(
    () => repository ?? new CommunityRepository(),
    [repository],
  );
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState<FeedQuery>(defaultQuery);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<{
    query: FeedQuery;
    reload: number;
    page: FeedPage | null;
  }>();
  const [topics, setTopics] = useState<{ tag: string; count: number }[]>([]);
  const [author, setAuthor] = useState<CommunityAuthor>();
  const [notice, setNotice] = useState("");
  const page =
    result?.query === query && result.reload === reload
      ? result.page
      : undefined;
  const filtered = Boolean(
    query.tag || query.kind || query.search || query.authorId,
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      () => {
        community.feed(query, controller.signal).then(
          (page) => {
            if (!controller.signal.aborted) setResult({ query, reload, page });
          },
          () => {
            if (!controller.signal.aborted)
              setResult({ query, reload, page: null });
          },
        );
      },
      query.search ? 275 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [community, query, reload]);

  useEffect(() => {
    const controller = new AbortController();
    community.trending(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setTopics(data);
      },
      () => {
        if (!controller.signal.aborted) setTopics([]);
      },
    );
    return () => controller.abort();
  }, [community, reload]);

  const date = new Intl.DateTimeFormat(language === "ur" ? "ur-PK" : "en-PK", {
    dateStyle: "medium",
  });
  const updateQuery = (changes: Partial<FeedQuery>) =>
    setQuery((value) => ({ ...value, page: 1, ...changes }));
  const refresh = () => setReload((value) => value + 1);
  const clear = () => {
    setSearch("");
    setAuthor(undefined);
    setQuery({ ...defaultQuery, sort: query.sort });
  };
  const selectAuthor = (author: CommunityAuthor) => {
    setAuthor(author);
    setSearch("");
    setQuery((value) => ({
      ...defaultQuery,
      sort: value.sort,
      authorId: author.id,
    }));
  };
  const updatePost = (post: CommunityPost) => {
    setResult((current) => {
      if (current?.query !== query || !current.page) return current;
      return {
        ...current,
        page: {
          ...current.page,
          data: current.page.data.map((item) =>
            item.id === post.id ? post : item,
          ),
        },
      };
    });
  };

  return (
    <section className="feed-page" aria-label={t("feed.tab.community")}>
      <h1>{t("feed.tab.community")}</h1>
      <FeedComposer
        community={community}
        onPosted={(post) => {
          setNotice(t("feed.posted"));
          if (filtered || query.page > 1 || query.sort === "top" || !page) {
            setSearch("");
            setAuthor(undefined);
            setQuery({ ...defaultQuery });
            return;
          }
          setResult((current) => {
            if (current?.query !== query || !current.page) return current;
            return {
              ...current,
              page: {
                ...current.page,
                data: [
                  post,
                  ...current.page.data.filter(({ id }) => id !== post.id),
                ].slice(0, current.page.limit),
                total: current.page.total + 1,
              },
            };
          });
        }}
      />
      {notice && (
        <p className="feed-notice" role="status">
          {notice}
        </p>
      )}
      <div className="card feed-controls">
        <div className="feed-control-grid">
          <label className="feed-search">
            <span className="sr-only">{t("feed.search")}</span>
            <LuSearch size={17} aria-hidden="true" />
            <input
              className="input"
              type="search"
              maxLength={80}
              placeholder={t("feed.search")}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                const search = event.target.value.trim();
                if (search !== (query.search ?? "")) updateQuery({ search });
              }}
            />
          </label>
          <label>
            <span className="sr-only">{t("feed.type")}</span>
            <select
              className="input"
              value={query.kind ?? ""}
              onChange={(event) =>
                updateQuery({
                  kind: (event.target.value || undefined) as
                    | PostKind
                    | undefined,
                })
              }
            >
              <option value="">{t("feed.allTypes")}</option>
              {POST_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {t(`feed.kind.${kind}`)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">{t("feed.sort")}</span>
            <select
              className="input"
              value={query.sort}
              onChange={(event) =>
                updateQuery({
                  sort: event.target.value === "top" ? "top" : "new",
                })
              }
            >
              <option value="new">{t("feed.latest")}</option>
              <option value="top">{t("feed.top")}</option>
            </select>
          </label>
        </div>
        {topics.length > 0 && (
          <div className="feed-topic-row">
            <span>{t("feed.trending")}</span>
            {topics.map(({ tag }) => (
              <button
                className="feed-tag-filter"
                key={tag}
                type="button"
                aria-pressed={query.tag === tag}
                onClick={() =>
                  updateQuery({ tag: query.tag === tag ? undefined : tag })
                }
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
        {filtered && (
          <div className="feed-topic-row">
            {query.tag && !topics.some(({ tag }) => tag === query.tag) && (
              <button
                type="button"
                className="feed-tag-filter"
                aria-pressed="true"
                onClick={() => updateQuery({ tag: undefined })}
              >
                #{query.tag} <LuX size={14} aria-hidden="true" />
                <span className="sr-only">{t("feed.clearTag")}</span>
              </button>
            )}
            <button
              className="feed-comments-toggle"
              type="button"
              onClick={clear}
            >
              {t("feed.clearFilters")}
            </button>
          </div>
        )}
      </div>

      {author && (
        <MemberCard key={author.id} author={author} community={community} />
      )}
      {page === undefined ? (
        <p className="card text-muted" role="status">
          {t("feed.loading")}
        </p>
      ) : page === null ? (
        <div className="card" role="alert">
          <p>{t("feed.loadFailed")}</p>
          <button type="button" className="btn btn-outline" onClick={refresh}>
            {t("feed.retry")}
          </button>
        </div>
      ) : (
        <>
          {page.data.length === 0 ? (
            <div className="card">
              <h2>{t(filtered ? "feed.noMatches" : "feed.post.noPosts")}</h2>
              <p className="text-muted">
                {t(filtered ? "feed.tryFilters" : "feed.post.noPostsDesc")}
              </p>
            </div>
          ) : (
            page.data.map((post) => (
              <FeedPostCard
                key={post.id}
                post={post}
                community={community}
                date={date}
                currentUserId={currentUserId}
                canRemove={post.author.id === currentUserId}
                onTag={(tag) => updateQuery({ tag })}
                onAuthor={selectAuthor}
                onUpdated={(updated) => {
                  if (filtered || query.sort === "top") refresh();
                  else updatePost(updated);
                }}
                onRemoved={() => {
                  if (page.data.length === 1 && query.page > 1)
                    updateQuery({ page: query.page - 1 });
                  else refresh();
                }}
              />
            ))
          )}
          {(query.page > 1 || page.total > page.limit) && (
            <div className="feed-pagination">
              <button
                type="button"
                className="btn btn-outline"
                disabled={query.page === 1}
                onClick={() => updateQuery({ page: query.page - 1 })}
              >
                {t("feed.previous")}
              </button>
              <span>
                {t("feed.page")
                  .replace("{page}", String(query.page))
                  .replace(
                    "{total}",
                    String(
                      Math.max(query.page, Math.ceil(page.total / page.limit)),
                    ),
                  )}
              </span>
              <button
                type="button"
                className="btn btn-outline"
                disabled={query.page * page.limit >= page.total}
                onClick={() => updateQuery({ page: query.page + 1 })}
              >
                {t("feed.next")}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function MemberCard({
  author,
  community,
}: {
  author: CommunityAuthor;
  community: CommunityRepository;
}) {
  const { t } = useLanguage();
  const [profile, setProfile] = useState<MemberProfile>();
  useEffect(() => {
    const controller = new AbortController();
    community.member(author.id, controller.signal).then(
      (profile) => {
        if (!controller.signal.aborted) setProfile(profile);
      },
      () => {},
    );
    return () => controller.abort();
  }, [author.id, community]);

  return (
    <section className="card feed-member" aria-label={author.name}>
      <h2>{author.name}</h2>
      {author.city && <p>{author.city}</p>}
      {profile && (
        <p>
          {t("feed.memberPosts").replace("{count}", String(profile.postCount))}
        </p>
      )}
      {!!profile?.reviewCount && (
        <p>
          {t("feed.memberRating")
            .replace("{rating}", String(profile.averageRating))
            .replace("{count}", String(profile.reviewCount))}
        </p>
      )}
    </section>
  );
}
