import { ApiClient } from "../api/client.ts";
import { resolveApiUrl } from "../loans/loan-repository.ts";

export const POST_KINDS = ["discussion", "question", "tip", "market"] as const;
export const REPORT_REASONS = [
  "spam",
  "abuse",
  "misinformation",
  "scam",
  "other",
] as const;
export type PostKind = (typeof POST_KINDS)[number];
export type ReportReason = (typeof REPORT_REASONS)[number];

export interface FeedQuery {
  tag?: string;
  kind?: PostKind;
  search?: string;
  sort: "new" | "top";
  page: number;
  authorId?: string;
}

export interface FeedPage {
  data: CommunityPost[];
  total: number;
  page: number;
  limit: number;
}

export interface MemberProfile extends CommunityAuthor {
  joinedAt: string;
  postCount: number;
  averageRating?: number;
  reviewCount?: number;
}

export interface PostInput {
  title: string;
  content: string;
  tags: string[];
  kind: PostKind;
}

export interface CommunityAuthor {
  id: string;
  name: string;
  role: string;
  city?: string;
}

export interface CommunityPost {
  id: string;
  author: CommunityAuthor;
  title: string;
  content: string;
  images: string[];
  tags: string[];
  commentCount: number;
  kind?: PostKind;
  likeCount?: number;
  likedByMe?: boolean;
  editedAt?: string;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentCommentId?: string;
  author: CommunityAuthor;
  content: string;
  createdAt: string;
}

export const MAX_POST_PHOTOS = 4;

export class CommunityRepository {
  private readonly client: Pick<ApiClient, "request">;

  constructor({ client }: { client?: Pick<ApiClient, "request"> } = {}) {
    this.client = client ?? new ApiClient();
  }

  async feed(filters: FeedQuery, signal: AbortSignal): Promise<FeedPage> {
    const { tag, kind, search, sort, page, authorId } = filters;
    const query = new URLSearchParams({
      limit: "20",
      sort,
      page: String(page),
    });
    if (tag) query.set("tag", tag);
    if (kind) query.set("kind", kind);
    if (search) query.set("q", search);
    if (authorId) query.set("authorId", authorId);
    const result = await this.client.request<FeedPage>(
      `/community/posts?${query.toString()}`,
      { signal },
    );
    return { ...result, data: result.data.map(withResolvedImages) };
  }

  trending(signal: AbortSignal) {
    return this.client.request<{ tag: string; count: number }[]>(
      "/community/posts/tags/trending",
      { signal },
    );
  }

  member(id: string, signal: AbortSignal) {
    return this.client.request<MemberProfile>(
      `/community/posts/members/${encodeURIComponent(id)}`,
      { signal },
    );
  }

  async create(input: PostInput & { photos: File[] }): Promise<CommunityPost> {
    const form = new FormData();
    form.set("title", input.title);
    form.set("content", input.content);
    form.set("kind", input.kind);
    if (input.tags.length) form.set("tags", input.tags.join(","));
    for (const photo of input.photos) form.append("images", photo);
    return withResolvedImages(
      await this.client.request<CommunityPost>("/community/posts", {
        method: "POST",
        body: form,
      }),
    );
  }

  async update(id: string, input: PostInput) {
    const post = await this.client.request<CommunityPost>(
      `/community/posts/${encodeURIComponent(id)}`,
      { method: "PATCH", body: input },
    );
    return withResolvedImages(post);
  }

  setLike(id: string, liked: boolean) {
    return this.client.request<{ likeCount: number; likedByMe: boolean }>(
      `/community/posts/${encodeURIComponent(id)}/like`,
      { method: liked ? "PUT" : "DELETE" },
    );
  }

  report(
    postId: string,
    reason: ReportReason,
    note: string,
    commentId?: string,
  ) {
    const target = commentId
      ? `/comments/${encodeURIComponent(commentId)}`
      : "";
    return this.client.request<void>(
      `/community/posts/${encodeURIComponent(postId)}${target}/report`,
      { method: "POST", body: { reason, ...(note ? { note } : {}) } },
    );
  }

  remove(postId: string): Promise<unknown> {
    return this.client.request(
      `/community/posts/${encodeURIComponent(postId)}`,
      {
        method: "DELETE",
      },
    );
  }

  comments(postId: string): Promise<CommunityComment[]> {
    return this.client.request<CommunityComment[]>(
      `/community/posts/${encodeURIComponent(postId)}/comments`,
    );
  }

  removeComment(postId: string, commentId: string): Promise<unknown> {
    return this.client.request(
      `/community/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
      { method: "DELETE" },
    );
  }

  addComment(
    postId: string,
    content: string,
    parentCommentId?: string,
  ): Promise<CommunityComment> {
    return this.client.request<CommunityComment>(
      `/community/posts/${encodeURIComponent(postId)}/comments`,
      {
        method: "POST",
        body: { content, ...(parentCommentId ? { parentCommentId } : {}) },
      },
    );
  }
}

function withResolvedImages(post: CommunityPost): CommunityPost {
  return { ...post, images: post.images.map(resolveApiUrl) };
}

/** "#Wheat, sowing" -> ["wheat", "sowing"], as the backend normalises them. */
export function parseTags(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[,\s]+/)
        .map((tag) => tag.trim().replace(/^#/, "").toLowerCase())
        .filter(Boolean),
    ),
  ];
}
