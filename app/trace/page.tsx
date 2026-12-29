import type { Metadata } from "next";
import TraceSearchClient from "@/components/trace/TraceSearchClient";
import { SITE_NAME, absoluteUrl } from "@/lib/seo/site";

const TITLE = "Trace Produce by QR Code or Batch ID";
const DESCRIPTION =
  "Verify any Farm2Fork produce listing or order by scanning its QR code or entering its batch ID. View the recorded Hyperledger Fabric farm-to-buyer journey.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: absoluteUrl("/trace") },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    url: absoluteUrl("/trace"),
    siteName: SITE_NAME,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
};

export default function TraceSearchPage() {
  return <TraceSearchClient />;
}
