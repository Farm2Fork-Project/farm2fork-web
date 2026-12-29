import type { Metadata } from "next";
import type { ReactNode } from "react";

// Individual product trace records are QR-specific views; keep them out of search indexes.
export const metadata: Metadata = {
  title: "Product Traceability Record",
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
