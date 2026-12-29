import { trackEvent, type AnalyticsItem } from "./ga";

export const PURCHASED_ORDERS_STORAGE_KEY = "f2f.analytics.purchased.v1";

export type ProductLike = {
  id: string;
  name: string;
  category?: string;
  qualityGrade?: string;
  price?: number;
  farmerId?: string;
  farmer?: { farmName?: string | null; city?: string | null } | null;
};

export function mapProductToGaItem(
  product: ProductLike,
  quantity?: number,
): AnalyticsItem {
  const item: AnalyticsItem = {
    item_id: product.id,
    item_name: product.name,
    item_category: product.category ?? "produce",
    item_variant: product.qualityGrade ? `grade_${product.qualityGrade}` : undefined,
    item_brand: product.farmer?.farmName ?? product.farmerId ?? undefined,
    price: product.price,
  };
  if (quantity !== undefined) item.quantity = quantity;
  return item;
}

/** How long after payment an order screen may still report the sale. */
const PURCHASE_REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * GA4 dates an event when it is sent, so an order list must only report fresh
 * payments. Without this, opening Orders would log every past sale as today's.
 */
export function isRecentlyPaid(paidAt: string | undefined, now = Date.now()): boolean {
  const paid = Date.parse(paidAt ?? "");
  return Number.isFinite(paid) && now - paid < PURCHASE_REPORT_WINDOW_MS;
}

function readPurchasedIds(): string[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(PURCHASED_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function markOrderPurchased(orderId: string): void {
  try {
    if (typeof window === "undefined") return;
    const ids = readPurchasedIds();
    if (!ids.includes(orderId)) {
      ids.push(orderId);
      window.localStorage.setItem(
        PURCHASED_ORDERS_STORAGE_KEY,
        JSON.stringify(ids.slice(-100)),
      );
    }
  } catch {
    /* ignore storage errors */
  }
}

export function trackCtaClick(params: {
  ctaId: string;
  destination?: string;
  section?: string;
}): void {
  trackEvent(
    "cta_click",
    {
      cta_id: params.ctaId,
      destination: params.destination,
      section: params.section,
    },
    { includeUtm: true },
  );
}

export function trackLanguageChanged(params: {
  fromLocale: "en" | "ur";
  toLocale: "en" | "ur";
}): void {
  trackEvent("language_changed", {
    from_locale: params.fromLocale,
    to_locale: params.toLocale,
  });
}

export function trackLogin(method: "email" | "google"): void {
  trackEvent("login", { method }, { includeUtm: true });
}

export function trackSignupStarted(params: {
  role: string;
  method: "email" | "google";
}): void {
  trackEvent(
    "signup_started",
    { signup_role: params.role, method: params.method },
    { includeUtm: true },
  );
}

export function trackSignUp(params: {
  role: string;
  method: "email" | "google";
}): void {
  trackEvent(
    "sign_up",
    { signup_role: params.role, method: params.method },
    { includeUtm: true },
  );
}

export function trackEmailVerified(role?: string): void {
  trackEvent(
    "email_verification_completed",
    { signup_role: role },
    { includeUtm: true },
  );
}

export function trackPasswordReset(): void {
  trackEvent("password_reset_requested");
}

export function trackLogout(): void {
  trackEvent("logout");
}

export function trackAuthError(params: {
  action: string;
  errorCode?: string;
}): void {
  trackEvent("auth_error", {
    auth_action: params.action,
    error_code: params.errorCode,
  });
}

export function trackViewItemList(params: {
  listId: string;
  listName: string;
  items: ProductLike[];
}): void {
  trackEvent("view_item_list", {
    item_list_id: params.listId,
    item_list_name: params.listName,
    item_count: params.items.length,
    items: params.items.slice(0, 20).map((p) => mapProductToGaItem(p)),
  });
}

export function trackSearch(params: {
  searchTerm: string;
  resultCount?: number;
  surface?: string;
}): void {
  const term = params.searchTerm.trim();
  if (!term) return;
  trackEvent("search", {
    search_term: term,
    result_count: params.resultCount,
    search_surface: params.surface,
  });
}

export function trackMarketplaceFilter(params: {
  category?: string;
  qualityGrade?: string;
  sortBy?: string;
  verifiedOrigin?: boolean;
  hasPriceRange?: boolean;
}): void {
  trackEvent("marketplace_filter_applied", {
    category: params.category,
    quality_grade: params.qualityGrade,
    sort_by: params.sortBy,
    verified_origin: params.verifiedOrigin,
    has_price_range: params.hasPriceRange,
  });
}

export function trackViewItem(product: ProductLike): void {
  trackEvent("view_item", {
    currency: "PKR",
    value: product.price,
    origin_status: undefined,
    items: [mapProductToGaItem(product, 1)],
  });
}

export function trackAddToCart(product: ProductLike, quantity: number): void {
  trackEvent(
    "add_to_cart",
    {
      currency: "PKR",
      value: (product.price ?? 0) * quantity,
      items: [mapProductToGaItem(product, quantity)],
    },
    { includeUtm: true },
  );
}

export function trackRemoveFromCart(product: ProductLike, quantity: number): void {
  trackEvent("remove_from_cart", {
    currency: "PKR",
    value: (product.price ?? 0) * quantity,
    items: [mapProductToGaItem(product, quantity)],
  });
}

export function trackViewCart(params: {
  value: number;
  itemCount: number;
  farmerGroupCount: number;
  items: AnalyticsItem[];
}): void {
  trackEvent("view_cart", {
    currency: "PKR",
    value: params.value,
    item_count: params.itemCount,
    farmer_group_count: params.farmerGroupCount,
    items: params.items.slice(0, 20),
  });
}

export function trackBeginCheckout(params: {
  value: number;
  itemCount: number;
  farmerGroupCount: number;
  items: AnalyticsItem[];
}): void {
  trackEvent(
    "begin_checkout",
    {
      currency: "PKR",
      value: params.value,
      item_count: params.itemCount,
      farmer_group_count: params.farmerGroupCount,
      items: params.items.slice(0, 20),
    },
    { includeUtm: true },
  );
}

export function trackAddShippingInfo(params: {
  value: number;
  deliveryFee: number;
  farmerGroupCount: number;
  city?: string;
  province?: string;
}): void {
  trackEvent("add_shipping_info", {
    currency: "PKR",
    value: params.value,
    shipping: params.deliveryFee,
    farmer_group_count: params.farmerGroupCount,
    shipping_city: params.city,
    shipping_province: params.province,
  });
}

export function trackAddPaymentInfo(params: {
  orderId: string;
  paymentType: string;
  value: number;
  currency?: string;
}): void {
  trackEvent(
    "add_payment_info",
    {
      order_id: params.orderId,
      payment_type: params.paymentType,
      value: params.value,
      currency: params.currency ?? "PKR",
    },
    { includeUtm: true },
  );
}

export function trackOrderCreated(params: {
  orderId: string;
  farmerId?: string;
  value: number;
  deliveryFee?: number;
  platformFee?: number;
  itemCount: number;
  currency?: string;
}): void {
  trackEvent(
    "order_created",
    {
      order_id: params.orderId,
      farmer_id: params.farmerId,
      value: params.value,
      shipping: params.deliveryFee,
      platform_fee: params.platformFee,
      item_count: params.itemCount,
      currency: params.currency ?? "PKR",
    },
    { includeUtm: true },
  );
}

export function trackPurchaseOnce(
  orderId: string,
  payload: {
    value: number;
    currency?: string;
    shipping?: number;
    paymentType?: string;
    items?: AnalyticsItem[];
  },
): boolean {
  if (!orderId) return false;
  if (readPurchasedIds().includes(orderId)) return false;
  markOrderPurchased(orderId);
  trackEvent(
    "purchase",
    {
      transaction_id: orderId,
      order_id: orderId,
      value: payload.value,
      currency: payload.currency ?? "PKR",
      shipping: payload.shipping,
      payment_type: payload.paymentType,
      items: payload.items?.slice(0, 20),
    },
    { includeUtm: true },
  );
  return true;
}

export function trackOrderCancelled(params: {
  orderId: string;
  value?: number;
}): void {
  trackEvent("order_cancelled", {
    order_id: params.orderId,
    value: params.value,
    currency: params.value !== undefined ? "PKR" : undefined,
  });
}

export function trackPaymentFailed(params: {
  orderId?: string;
  paymentType?: string;
  reason?: string;
}): void {
  trackEvent("payment_failed", {
    order_id: params.orderId,
    payment_type: params.paymentType,
    failure_reason: params.reason,
  });
}

export function trackTraceLookupStarted(params: {
  targetType: "product" | "order";
  source: "manual" | "camera" | "direct_url";
  targetId?: string;
}): void {
  trackEvent("trace_lookup_started", {
    target_type: params.targetType,
    lookup_source: params.source,
    target_id: params.targetId,
  });
}

export function trackTraceVerified(params: {
  targetType: "product" | "order";
  targetId: string;
  originStatus: string;
  eventCount?: number;
}): void {
  trackEvent(
    "trace_verified",
    {
      target_type: params.targetType,
      target_id: params.targetId,
      origin_status: params.originStatus,
      event_count: params.eventCount,
    },
    { includeUtm: true },
  );
}

export function trackTraceLookupFailed(params: {
  targetType?: "product" | "order";
  reason: "not_found" | "invalid" | "error";
}): void {
  trackEvent("trace_lookup_failed", {
    target_type: params.targetType,
    failure_reason: params.reason,
  });
}

export function trackShare(params: {
  contentType: string;
  itemId: string;
  method: string;
}): void {
  trackEvent("share", {
    content_type: params.contentType,
    item_id: params.itemId,
    method: params.method,
  });
}

export function trackListingSaved(params: {
  isEdit: boolean;
  productId?: string;
  category?: string;
  qualityGrade?: string;
  unit?: string;
  price?: number;
  photoCount?: number;
}): void {
  trackEvent(params.isEdit ? "listing_updated" : "listing_created", {
    product_id: params.productId,
    category: params.category,
    quality_grade: params.qualityGrade,
    unit: params.unit,
    price: params.price,
    currency: params.price !== undefined ? "PKR" : undefined,
    photo_count: params.photoCount,
  });
}

export function trackListingStatusToggled(params: {
  productId: string;
  newStatus: string;
}): void {
  trackEvent("listing_status_toggled", {
    product_id: params.productId,
    new_status: params.newStatus,
  });
}

export function trackListingDeleted(productId: string): void {
  trackEvent("listing_deleted", { product_id: productId });
}

export function trackAiPriceRequested(cropType?: string): void {
  trackEvent("ai_price_suggestion_requested", { crop_type: cropType });
}

export function trackAiPriceCompleted(params: {
  cropType?: string;
  minPrice?: number;
  maxPrice?: number;
  confidence?: number;
}): void {
  trackEvent("ai_price_suggestion_completed", {
    crop_type: params.cropType,
    min_price: params.minPrice,
    max_price: params.maxPrice,
    confidence: params.confidence,
  });
}

export function trackAiPriceApplied(params: {
  cropType?: string;
  price?: number;
}): void {
  trackEvent("ai_price_suggestion_applied", {
    crop_type: params.cropType,
    price: params.price,
    currency: params.price !== undefined ? "PKR" : undefined,
  });
}

export function trackAiQualityRequested(cropType?: string): void {
  trackEvent("ai_quality_check_requested", { crop_type: cropType });
}

export function trackAiQualityCompleted(params: {
  cropType?: string;
  modelGrade?: string;
  suggestedGrade?: string;
  confidence?: number;
  needsReview?: boolean;
}): void {
  trackEvent("ai_quality_check_completed", {
    crop_type: params.cropType,
    model_grade: params.modelGrade,
    suggested_grade: params.suggestedGrade,
    confidence: params.confidence,
    needs_review: params.needsReview,
  });
}

export function trackAiGradeApplied(params: {
  cropType?: string;
  grade: string;
}): void {
  trackEvent("ai_quality_grade_applied", {
    crop_type: params.cropType,
    quality_grade: params.grade,
  });
}

export function trackTransporterAvailability(params: {
  online: boolean;
  source: "gps" | "map_pin" | "manual";
}): void {
  trackEvent("transporter_availability_changed", {
    online: params.online,
    location_source: params.source,
  });
}

export function trackDeliveryOfferAction(params: {
  orderId: string;
  accepted: boolean;
}): void {
  trackEvent(
    params.accepted ? "delivery_offer_accepted" : "delivery_offer_declined",
    { order_id: params.orderId },
  );
}

export function trackShipmentStatusUpdated(params: {
  shipmentId: string;
  status: string;
}): void {
  trackEvent("shipment_status_updated", {
    shipment_id: params.shipmentId,
    shipment_status: params.status,
  });
}

export function trackDeliveryIssueReported(params: {
  shipmentId: string;
  reason?: string;
}): void {
  trackEvent("delivery_issue_reported", {
    shipment_id: params.shipmentId,
    issue_reason: params.reason,
  });
}

export function trackLoanApplied(params: {
  amount: number;
  durationMonths: number;
  documentCount?: number;
}): void {
  trackEvent("loan_application_submitted", {
    amount: params.amount,
    currency: "PKR",
    duration_months: params.durationMonths,
    document_count: params.documentCount,
  });
}

export function trackLoanReviewStarted(loanId: string): void {
  trackEvent("loan_review_started", { loan_id: loanId });
}

export function trackLoanDecision(params: {
  loanId: string;
  decision: "approved" | "rejected";
}): void {
  trackEvent("loan_decision_recorded", {
    loan_id: params.loanId,
    decision: params.decision,
  });
}

export function trackLoanInstalmentPaid(params: {
  loanId: string;
  instalmentIndex: number;
}): void {
  trackEvent("loan_instalment_marked_paid", {
    loan_id: params.loanId,
    instalment_index: params.instalmentIndex,
  });
}

export function trackReviewSubmitted(params: {
  orderId: string;
  rating: number;
  hasComment: boolean;
}): void {
  trackEvent("review_submitted", {
    order_id: params.orderId,
    rating: params.rating,
    has_comment: params.hasComment,
  });
}

export function trackReviewReplied(reviewId: string): void {
  trackEvent("review_replied", { review_id: reviewId });
}

export function trackCommunityPostSaved(params: {
  isEdit: boolean;
  kind?: string;
  tagCount?: number;
}): void {
  trackEvent(params.isEdit ? "community_post_updated" : "community_post_created", {
    post_kind: params.kind,
    tag_count: params.tagCount,
  });
}

export function trackCommunityPostLiked(params: {
  postId: string;
  liked: boolean;
}): void {
  trackEvent("community_post_liked", {
    post_id: params.postId,
    liked: params.liked,
  });
}

export function trackCommunityCommentAdded(postId: string): void {
  trackEvent("community_comment_added", { post_id: postId });
}

export function trackCommunityReported(params: {
  targetType: "post" | "comment";
  reason?: string;
}): void {
  trackEvent("community_content_reported", {
    target_type: params.targetType,
    report_reason: params.reason,
  });
}
