import { OpenAppOnLoad } from "./OpenAppOnLoad";

export function MobilePaymentReturn({ orderId, result }: { orderId: string; result: "complete" | "cancel" }) {
  const query = new URLSearchParams({ orderId, result });
  const href = `farm2fork://app/payments?${query}`;
  return <main className="cart-empty">
    <OpenAppOnLoad href={href} />
    <h1>{result === "cancel" ? "Checkout closed" : "Return from checkout"}</h1>
    <p>Return to the app to check your saved order. Payment status is confirmed by the server.</p>
    <a className="btn btn-primary" href={href}>Return to Farm2Fork</a>
    <p>If the app does not open, launch Farm2Fork and continue payment from Orders.</p>
  </main>;
}
