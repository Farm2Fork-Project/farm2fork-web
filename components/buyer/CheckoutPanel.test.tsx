import { chooseOption } from "@/test/map-helpers";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { LanguageProvider } from "@/components/LanguageContext";
import type { CartFarmerGroup } from "@/lib/cart/cart.ts";
import { CheckoutPanel } from "./CheckoutPanel";

const groups: CartFarmerGroup[] = [
  {
    farmerId: "farmer-1",
    items: [
      {
        productId: "product-1",
        farmerId: "farmer-1",
        quantity: 2,
        product: {
          id: "product-1",
          farmerId: "farmer-1",
          name: "Roma Tomatoes",
          price: 120,
          quantity: 20,
          unit: "kg",
          images: [],
          status: "active",
        },
      },
    ],
  },
  {
    farmerId: "farmer-2",
    items: [
      {
        productId: "product-2",
        farmerId: "farmer-2",
        quantity: 1,
        product: {
          id: "product-2",
          farmerId: "farmer-2",
          name: "Kinnow Oranges",
          price: 150,
          quantity: 20,
          unit: "kg",
          images: [],
          status: "active",
        },
      },
    ],
  },
];

const LAHORE = { lat: 31.5204, lng: 74.3587 };

function stubGeolocation() {
  vi.stubGlobal("navigator", {
    ...navigator,
    geolocation: {
      getCurrentPosition: (ok: PositionCallback) =>
        ok({
          coords: { latitude: LAHORE.lat, longitude: LAHORE.lng },
        } as GeolocationPosition),
    },
  });
}

function renderPanel(
  repository: Parameters<typeof CheckoutPanel>[0]["repository"],
) {
  const onConfirmedFarmers = vi.fn();
  const onViewOrders = vi.fn();
  render(
    <LanguageProvider>
      <CheckoutPanel
        groups={groups}
        repository={repository}
        onConfirmedFarmers={onConfirmedFarmers}
        onViewOrders={onViewOrders}
      />
    </LanguageProvider>,
  );
  return { onConfirmedFarmers, onViewOrders, user: userEvent.setup() };
}

async function fillAddress(user: ReturnType<typeof userEvent.setup>) {
  await chooseOption(user, "Province", "Punjab");
  await chooseOption(user, "City", "Lahore");
  await user.type(screen.getByLabelText("Street, area or landmark"), "12 Mall Road");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("CheckoutPanel prices each farmer group once the drop-off is pinned, then orders and pays", async () => {
  stubGeolocation();
  const quoteOrder = vi.fn().mockResolvedValue({
    totalAmount: 240,
    platformFeePercent: 5,
    platformFeeAmount: 12,
    deliveryFee: 1150,
    deliveryDistanceKm: 39.7,
    grandTotal: 1402,
  });
  const createOrder = vi
    .fn()
    .mockResolvedValueOnce({ id: "order-1" })
    .mockResolvedValueOnce({ id: "order-2" });
  const initiatePayment = vi
    .fn()
    .mockResolvedValueOnce({
      payment: { id: "payment-1", status: "pending", gateway: "safepay" },
      checkoutUrl:
        "https://sandbox.api.getsafepay.com/checkout/pay?tracker=one",
    })
    .mockResolvedValueOnce({
      payment: { id: "payment-2", status: "pending", gateway: "safepay" },
      checkoutUrl:
        "https://sandbox.api.getsafepay.com/checkout/pay?tracker=two",
    });
  const { onConfirmedFarmers, onViewOrders, user } = renderPanel({
    createOrder,
    initiatePayment,
    quoteOrder,
  });

  await fillAddress(user);
  expect(
    screen.getAllByText("Pin the drop-off to see the delivery fee"),
  ).toHaveLength(2);

  await user.click(
    screen.getByRole("button", { name: /Use my current location/ }),
  );
  expect(await screen.findAllByText("PKR 1,402.00")).toHaveLength(2);
  expect(quoteOrder).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Total for all 2 orders")).toBeVisible();
  expect(
    screen.getByRole("button", { name: /^Place 2 orders · PKR\s2,804\.00$/ }),
  ).toBeEnabled();
  expect(quoteOrder.mock.calls[0][0].shippingAddress).toMatchObject(LAHORE);

  await user.click(
    screen.getByRole("button", { name: /^Place (\d+ )?orders?/ }),
  );

  const shippingAddress = {
    street: "12 Mall Road",
    city: "Lahore",
    province: "Punjab",
    ...LAHORE,
  };
  expect(createOrder).toHaveBeenNthCalledWith(1, {
    items: [{ productId: "product-1", quantity: 2 }],
    shippingAddress,
  }, expect.any(String));
  expect(createOrder).toHaveBeenNthCalledWith(2, {
    items: [{ productId: "product-2", quantity: 1 }],
    shippingAddress,
  }, expect.any(String));
  expect(initiatePayment).toHaveBeenNthCalledWith(1, "order-1", "safepay");
  expect(initiatePayment).toHaveBeenNthCalledWith(2, "order-2", "safepay");
  expect(onConfirmedFarmers).toHaveBeenCalledWith(["farmer-1", "farmer-2"]);
  expect(screen.getByText("2 orders placed")).toBeVisible();
  expect(screen.getAllByText("Awaiting payment")).toHaveLength(2);
  expect(screen.queryByText(/farmer group/i)).not.toBeInTheDocument();
  expect(
    screen.getAllByRole("link", { name: /^Pay PKR\s1,402\.00 to / }),
  ).toHaveLength(2);

  await user.click(screen.getByRole("button", { name: "View orders" }));
  expect(onViewOrders).toHaveBeenCalled();
});

test("CheckoutPanel refuses to order without a drop-off pin", async () => {
  const createOrder = vi.fn();
  const { user } = renderPanel({
    createOrder,
    initiatePayment: vi.fn(),
    quoteOrder: vi.fn(),
  });
  await fillAddress(user);
  await user.click(
    screen.getByRole("button", { name: /^Place (\d+ )?orders?/ }),
  );
  expect(
    screen.getByRole("button", { name: /^Place (\d+ )?orders?/ }),
  ).toBeDisabled();
  expect(createOrder).not.toHaveBeenCalled();
});

test("CheckoutPanel provides recovery when a delivery quote fails", async () => {
  stubGeolocation();
  const { user } = renderPanel({
    createOrder: vi.fn(),
    initiatePayment: vi.fn(),
    quoteOrder: vi.fn().mockRejectedValue(new Error("400")),
  });
  await user.click(
    screen.getByRole("button", { name: /Use my current location/ }),
  );
  expect(
    await screen.findAllByText(/Could not calculate this order/),
  ).toHaveLength(2);
});
