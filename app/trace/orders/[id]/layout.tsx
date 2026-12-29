import type { Metadata } from "next";
import type { ReactNode } from "react";

// Order-specific trace records must never be indexed or followed by search engines.
export const metadata: Metadata = {
  title: "Order Traceability Record",
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
