import { unstable_cache } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { norm } from "@/lib/search";
import { createClient } from "@/lib/supabase/server";

type MenuSearchEntry = { slug: string; searchText: string };

const getCachedMenuSearchIndex = unstable_cache(async (): Promise<MenuSearchEntry[]> => {
  const supabase = createClient();
  const pageSize = 1000;
  const items: Array<{
    category_id: string;
    name_ar: string;
    name_en: string | null;
    description_ar: string | null;
    description_en: string | null;
    tags: string[];
  }> = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from("items")
      .select("category_id,name_ar,name_en,description_ar,description_en,tags")
      .eq("is_available", true)
      .range(from, from + pageSize - 1);
    if (error) {
      throw new Error(`Could not load menu search data: ${error.message}`);
    }
    items.push(...data);
    if (data.length < pageSize) break;
  }

  const [categoriesResult, restaurantsResult] = await Promise.all([
    supabase.from("categories").select("id,restaurant_id"),
    supabase.from("restaurants").select("id,slug").eq("is_published", true),
  ]);
  if (categoriesResult.error) {
    throw new Error(`Could not load menu search categories: ${categoriesResult.error.message}`);
  }
  if (restaurantsResult.error) {
    throw new Error(`Could not load menu search restaurants: ${restaurantsResult.error.message}`);
  }

  const restaurantByCategory = new Map(
    categoriesResult.data.map((category) => [category.id, category.restaurant_id]),
  );
  const slugByRestaurant = new Map(
    restaurantsResult.data.map((restaurant) => [restaurant.id, restaurant.slug]),
  );
  const searchTextBySlug = new Map<string, string[]>();

  for (const item of items) {
    const restaurantId = restaurantByCategory.get(item.category_id);
    const slug = restaurantId ? slugByRestaurant.get(restaurantId) : undefined;
    if (!slug) continue;

    const searchText = [
      item.name_ar,
      item.name_en,
      item.description_ar,
      item.description_en,
      ...(item.tags ?? []),
    ].filter(Boolean).join(" ");
    const restaurantSearchText = searchTextBySlug.get(slug) ?? [];
    restaurantSearchText.push(searchText);
    searchTextBySlug.set(slug, restaurantSearchText);
  }

  return [...searchTextBySlug].map(([slug, entries]) => ({
    slug,
    searchText: norm(entries.join(" ")),
  }));
}, ["public-menu-search-index"], { revalidate: 300, tags: ["public-restaurant-data"] });

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!query || query.length > 80) {
    return NextResponse.json({ error: "Search query must contain 1 to 80 characters." }, { status: 400 });
  }

  try {
    const normalizedQuery = norm(query);
    const index = await getCachedMenuSearchIndex();
    const slugs = index
      .filter((entry) => entry.searchText.includes(normalizedQuery))
      .map((entry) => entry.slug);
    return NextResponse.json({ slugs });
  } catch (error) {
    console.error("Could not search public restaurant menus:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not search restaurant menus." },
      { status: 500 },
    );
  }
}
