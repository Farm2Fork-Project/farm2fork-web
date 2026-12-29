import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { LanguageProvider } from "@/components/LanguageContext";
import { OrderReview, useBuyerReviews } from "./OrderReview";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function ReviewAction() {
  return (
    <OrderReview orderId="delivered-order" model={useBuyerReviews(true)} />
  );
}

test("submits one verified-purchase review and shows it when the order is reopened", async () => {
  const review = {
    id: "r1",
    orderId: "delivered-order",
    rating: 4,
    comment: "Packed well",
  };
  let saved = false;
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith("/reviews/mine"))
      return Response.json(saved ? [review] : []);
    saved = true;
    return Response.json(review, { status: 201 });
  });
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.test");
  vi.stubGlobal("fetch", fetch);

  const mount = () =>
    render(
      <LanguageProvider eager>
        <ReviewAction />
      </LanguageProvider>,
    );
  const view = mount();
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: "Rate this order" }),
  );
  expect(screen.getByRole("button", { name: "Submit review" })).toBeDisabled();
  await user.click(screen.getByRole("radio", { name: "4 out of 5 stars" }));
  await user.type(screen.getByLabelText("Comment (optional)"), "Packed well");
  await user.click(screen.getByRole("button", { name: "Submit review" }));
  expect(fetch).toHaveBeenCalledWith(
    "https://api.test/reviews",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({
        orderId: "delivered-order",
        rating: 4,
        comment: "Packed well",
      }),
    }),
  );
  expect(await screen.findByText("Review submitted")).toBeVisible();
  view.unmount();

  mount();
  expect(await screen.findByText("Packed well")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Rate this order" }),
  ).not.toBeInTheDocument();
});
