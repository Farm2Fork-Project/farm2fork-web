import type { Metadata } from "next";
import { CityLandingView } from "@/components/site/views/CityLandingView";
import { CITIES, cityPath } from "@/lib/content/cities";
import { buildMetadata } from "@/lib/seo/metadata";

type Params = { city: string };

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams(): Params[] {
  return CITIES.map((city) => ({ city: city.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { city } = await params;
  return buildMetadata({ path: cityPath(city), locale: "ur" });
}

export default async function UrduCityPage({ params }: { params: Promise<Params> }) {
  const { city } = await params;
  return <CityLandingView slug={city} locale="ur" />;
}
