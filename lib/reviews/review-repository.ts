import { ApiClient } from "@/lib/api/client";

export interface Review {
  id: string;
  orderId: string;
  farmerId: string;
  buyerName: string;
  productNames: string[];
  rating: number;
  comment?: string;
  farmerReply?: string;
  createdAt: string;
}

export interface ReviewPage {
  summary: { average: number; count: number; distribution: number[] };
  data: Review[];
  total: number;
  page: number;
  limit: number;
}

export class ReviewRepository {
  constructor(
    private readonly client: Pick<ApiClient, "request"> = new ApiClient(),
  ) {}

  mine(signal: AbortSignal) {
    return this.client.request<Review[]>("/reviews/mine", { signal });
  }

  create(orderId: string, rating: number, comment: string) {
    return this.client.request<Review>("/reviews", {
      method: "POST",
      body: { orderId, rating, ...(comment ? { comment } : {}) },
    });
  }

  forFarmer(farmerId: string, page: number) {
    return this.client.request<ReviewPage>(
      `/reviews/farmers/${encodeURIComponent(farmerId)}?page=${page}`,
    );
  }

  reply(id: string, reply: string) {
    return this.client.request<Review>(
      `/reviews/${encodeURIComponent(id)}/reply`,
      {
        method: "POST",
        body: { reply },
      },
    );
  }
}
