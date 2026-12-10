import { NextResponse } from "next/server";
import {
  sanitizeSearchQuery,
  searchCharacters,
  searchCreators,
  type SearchSort,
} from "@/server/services/discovery-service";

const CATEGORY_PATTERN = /^[a-z0-9-]{2,32}$/;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = sanitizeSearchQuery(searchParams.get("q"));

  if (!query) {
    return NextResponse.json(
      { error: "Enter a search term." },
      { status: 400 },
    );
  }

  const type =
    searchParams.get("type") === "creators" ? "creators" : "characters";
  const sort: SearchSort =
    searchParams.get("sort") === "popular" ? "popular" : "relevance";
  const categoryParam = searchParams.get("category");
  const categoryId =
    categoryParam && CATEGORY_PATTERN.test(categoryParam) ? categoryParam : null;

  if (categoryParam && !categoryId) {
    return NextResponse.json(
      { error: "Invalid category." },
      { status: 400 },
    );
  }

  const results =
    type === "creators"
      ? await searchCreators(query)
      : await searchCharacters(query, { categoryId, sort });

  return NextResponse.json({ query, type, sort, results });
}
