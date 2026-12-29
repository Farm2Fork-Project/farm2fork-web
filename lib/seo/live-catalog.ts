import { toBuyerProduct, type ApiPage, type ApiProduct, type BuyerProduct } from "@/lib/api/contracts.ts";

export type PublicRateEntry = {
  commodity: string;
  unit: string;
  minPrice: number;
  maxPrice: number;
  fairPrice?: number;
};

export type PublicRateList = {
  id: string;
  tradingDate: string;
  market: string;
  source: string;
  sourceUrl: string;
  status: string;
  entryCount: number;
  publishedAt?: string;
  entries: PublicRateEntry[];
};

const FETCH_TIMEOUT_MS = 3500;

function apiBase(): string | null {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  return base ? base.replace(/\/+$/, "") : null;
}

/**
 * Fetches active public produce listings on the server for SSR pages and the
 * sitemap. Returns an empty list gracefully when the API is unset or unreachable.
 */
export async function loadPublicProducts(
  query: {
    limit?: number;
    category?: string;
    search?: string;
    qualityGrade?: string;
    verifiedOrigin?: boolean;
  } = {},
): Promise<BuyerProduct[]> {
  const base = apiBase();
  if (!base) return [];

  const params = new URLSearchParams();
  params.set("status", "active");
  if (query.limit) params.set("limit", String(query.limit));
  if (query.category) params.set("category", query.category);
  if (query.search) params.set("search", query.search);
  if (query.qualityGrade) params.set("qualityGrade", query.qualityGrade);
  if (query.verifiedOrigin) params.set("verifiedOrigin", "true");
  params.set("sortBy", "createdAt");
  params.set("sortOrder", "desc");

  try {
    const response = await fetch(`${base}/products?${params.toString()}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as ApiPage<ApiProduct>;
    if (!Array.isArray(payload.data)) return [];
    return payload.data
      .map(toBuyerProduct)
      .filter((product) => product.status === "active" && product.quantity > 0);
  } catch {
    return [];
  }
}

/**
 * Fetches a single public product by ID for SSR hydration and metadata.
 * `null` means 404; `"unavailable"` means the API is unset or unreachable.
 */
export async function loadPublicProductById(
  id: string,
): Promise<ApiProduct | null | "unavailable"> {
  const base = apiBase();
  if (!base) return "unavailable";

  try {
    const response = await fetch(`${base}/products/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (response.status === 404) return null;
    if (!response.ok) return "unavailable";
    return (await response.json()) as ApiProduct;
  } catch {
    return "unavailable";
  }
}

/**
 * Attempts to read published mandi rate lists. The current API requires auth
 * on `/rates/*`, so 401/403 or missing API returns null cleanly without failing SSR.
 */
export async function loadPublicMandiRates(market?: string): Promise<PublicRateList | null> {
  const base = apiBase();
  if (!base) return null;

  const query = market ? `?market=${encodeURIComponent(market)}` : "";
  try {
    const response = await fetch(`${base}/rates/latest${query}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as PublicRateList | null;
    if (!data || !Array.isArray(data.entries)) return null;
    return data;
  } catch {
    return null;
  }
}

/** Attempts to list markets with published rate lists, returning [] when unavailable or auth-gated. */
export async function loadPublicMarkets(): Promise<string[]> {
  const base = apiBase();
  if (!base) return [];

  try {
    const response = await fetch(`${base}/rates/markets`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return [];
    const data = (await response.json()) as unknown;
    return Array.isArray(data) ? data.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** Fetches a farmer's public review summary for Product AggregateRating JSON-LD. */
export async function loadPublicFarmerRating(
  farmerId: string,
): Promise<{ average: number; count: number } | null> {
  const base = apiBase();
  if (!base || !farmerId) return null;

  try {
    const response = await fetch(
      `${base}/reviews/farmers/${encodeURIComponent(farmerId)}?limit=1`,
      {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      summary?: { average?: number; count?: number };
    };
    const average = payload.summary?.average ?? 0;
    const count = payload.summary?.count ?? 0;
    if (count <= 0 || average <= 0) return null;
    return { average: Math.round(average * 10) / 10, count };
  } catch {
    return null;
  }
}
