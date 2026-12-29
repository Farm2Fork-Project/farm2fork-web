import { DEFAULT_IOS_APP_ID, appleAssociation } from "@/lib/links/associations";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    appleAssociation({ IOS_APP_IDS: process.env.IOS_APP_IDS || DEFAULT_IOS_APP_ID }),
    {
      headers: { "Cache-Control": "public, max-age=300" },
    },
  );
}
