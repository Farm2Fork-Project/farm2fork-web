import { redirect } from "next/navigation";
import { MobilePaymentReturn } from "@/components/buyer/MobilePaymentReturn";
import { mobileOrderIdFrom } from "@/lib/buyer/mobile-payment-return";

export default async function PaymentReturnPage({ searchParams }: {
  searchParams: Promise<{ mobileOrderId?: string | string[] }>;
}) {
  const orderId = mobileOrderIdFrom((await searchParams).mobileOrderId);
  if (orderId) return <MobilePaymentReturn orderId={orderId} result="complete" />;
  redirect("/?payment_return=complete");
}
