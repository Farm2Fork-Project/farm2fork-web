import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { LanguageProvider } from "@/components/LanguageContext";
import PrivateOrderDetails from "./PrivateOrderDetails";
vi.mock("@/components/auth/PortalGate", () => ({
  PortalGate: ({
    children,
  }: {
    children: (user: { id: string }) => React.ReactNode;
  }) => children({ id: "buyer" }),
}));
beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
test("does not show private content when order access is denied", async () => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.test");
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ message: "Forbidden" }), { status: 403 }),
      ),
  );
  render(
    <LanguageProvider eager>
      <PrivateOrderDetails orderId="6a2fe77bb77795516febc287" />
    </LanguageProvider>,
  );
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You do not have access to this order",
    ),
  );
  expect(screen.queryByText("Delivery address")).not.toBeInTheDocument();
});


test("shows fractional platform fees and totals at PKR precision", async () => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.test");
  const order = {
    id: "6a2fe77bb77795516febc288",
    status: "pending",
    items: [{ productId: "wheat", productName: "Wheat", quantity: 1, unit: "kg", subtotal: 150 }],
    totalAmount: 150,
    platformFeeAmount: 7.5,
    deliveryFee: 280,
    grandTotal: 437.5,
    shippingAddress: { city: "Bahawalpur" },
  };
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(order)));
  render(
    <LanguageProvider eager>
      <PrivateOrderDetails orderId={order.id} />
    </LanguageProvider>,
  );
  expect(await screen.findByText(/\b7\.50\b/)).toBeVisible();
  expect(screen.getByText(/\b437\.50\b/)).toBeVisible();
});
