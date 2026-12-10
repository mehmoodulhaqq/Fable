import type { Metadata } from "next";
import { SearchLanding } from "@/features/discovery/discovery-search";
import { getTrendingSearches } from "@/server/services/discovery-service";

export const instant = false;

export const metadata: Metadata = {
  title: "Search",
};

export default async function SearchPage() {
  const trending = await getTrendingSearches();

  return <SearchLanding trending={trending} />;
}
