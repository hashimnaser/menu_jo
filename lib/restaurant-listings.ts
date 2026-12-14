import { createClient } from "@/lib/supabase/server";
import type { Restaurant } from "@/lib/data";
import type { Locale } from "@/lib/i18n";
import { hasWorkingHours } from "@/lib/opening-hours";
import {
  getLocalizedRestaurantCategoryLabels,
  getRestaurantCategoryIds,
} from "@/lib/restaurant-categories";

const restaurantSelect =
  "id,name,name_ar,name_en,slug,description,description_en,logo,logo_url,cover_image,cover_url,rating,location,location_en,phone,whatsapp,cuisine,cuisine_en,restaurant_categories,restaurant_categories_en,working_hours,is_open_now,is_published,price_range_min,price_range_max,created_at,categories(id,name,name_en,sort_order,restaurant_id,created_at,items(id,name_ar,name_en,description_ar,description_en,price,image_url,tags,meal_type,is_available,category_id,created_at)),branches(id,branch_name_ar,branch_name_en,address_ar,address_en,latitude,longitude,google_maps_url,phone,whatsapp,working_hours,is_open,area_id,areas(id,name_ar,name_en,slug,city_id,cities(id,name_ar,name_en,slug)))";

export async function getRestaurantListings(locale: Locale): Promise<{
  restaurants: Restaurant[];
  coordinatesAvailable: boolean;
}> {
  const supabase = createClient();
  const [restaurantResult, coordinatesResult, reviewsResult, serviceTypesResult] = await Promise.all([
    supabase
      .from("restaurants")
      .select(restaurantSelect)
      .eq("is_published", true)
      .order("sort_order", { referencedTable: "categories", ascending: true })
      .order("name"),
    supabase.from("restaurants").select("slug,latitude,longitude,google_maps_url").eq("is_published", true),
    supabase.from("reviews").select("restaurant_id,rating"),
    supabase.from("restaurants").select("slug,service_types").eq("is_published", true),
  ]);

  if (restaurantResult.error) {
    throw new Error(`Could not load restaurants from Supabase: ${restaurantResult.error.message}`);
  }

  const coordinatesUnavailable =
    coordinatesResult.error?.code === "42703" &&
    /latitude|longitude|google_maps_url/.test(coordinatesResult.error.message);
  if (coordinatesResult.error && !coordinatesUnavailable) {
    throw new Error(`Could not load restaurant coordinates from Supabase: ${coordinatesResult.error.message}`);
  }
  const serviceTypesUnavailable =
    serviceTypesResult.error?.code === "42703" &&
    /service_types/.test(serviceTypesResult.error.message);
  if (serviceTypesResult.error && !serviceTypesUnavailable) {
    throw new Error(`Could not load restaurant service types from Supabase: ${serviceTypesResult.error.message}`);
  }
  if (reviewsResult.error) {
    throw new Error(`Could not load restaurant reviews from Supabase: ${reviewsResult.error.message}`);
  }

  const coordinatesBySlug = new Map(
    (coordinatesResult.data ?? []).map((restaurant) => [restaurant.slug, restaurant]),
  );
  const serviceTypesBySlug = new Map(
    (serviceTypesResult.data ?? []).map((restaurant) => [restaurant.slug, restaurant.service_types ?? []]),
  );
  const reviewStats = new Map<string, { total: number; count: number }>();
  for (const review of reviewsResult.data ?? []) {
    const stats = reviewStats.get(review.restaurant_id) ?? { total: 0, count: 0 };
    stats.total += review.rating;
    stats.count += 1;
    reviewStats.set(review.restaurant_id, stats);
  }

  const restaurants: Restaurant[] = (restaurantResult.data ?? []).map((restaurant) => {
    const coordinates = coordinatesBySlug.get(restaurant.slug);
    const review = reviewStats.get(restaurant.id);
    const branchRows = Array.isArray(restaurant.branches)
      ? restaurant.branches
      : restaurant.branches
        ? [restaurant.branches]
        : [];
    const primaryBranch = branchRows[0];
    const workingHours = hasWorkingHours(primaryBranch?.working_hours)
      ? primaryBranch?.working_hours
      : restaurant.working_hours;
    const area = primaryBranch?.areas;
    const city = area?.cities;
    const localizedCity = locale === "en"
      ? city?.name_en || restaurant.location_en || restaurant.location || "Jordan"
      : city?.name_ar || restaurant.location || "الأردن";
    const categoryRows = Array.isArray(restaurant.categories)
      ? restaurant.categories
      : restaurant.categories
        ? [restaurant.categories]
        : [];
    const restaurantCategoryIds = getRestaurantCategoryIds([
      ...(restaurant.restaurant_categories ?? []),
      ...(restaurant.restaurant_categories_en ?? []),
      restaurant.cuisine,
      restaurant.cuisine_en,
    ]);
    const categoryLabels = [
      ...getLocalizedRestaurantCategoryLabels(restaurantCategoryIds, locale),
      ...(locale === "en" ? restaurant.restaurant_categories_en : restaurant.restaurant_categories) ?? [],
    ].filter((label, index, labels) => Boolean(label?.trim()) && labels.indexOf(label) === index);

    return {
      id: restaurant.id,
      isPublished: restaurant.is_published,
      slug: restaurant.slug,
      name: locale === "en" ? restaurant.name_en || restaurant.name : restaurant.name,
      nameEn: restaurant.name_en,
      logo: restaurant.logo_url ?? restaurant.logo,
      coverImage: restaurant.cover_url ?? restaurant.cover_image,
      tagline: locale === "en"
        ? restaurant.description_en || restaurant.description || restaurant.location_en || restaurant.location || ""
        : restaurant.description || restaurant.location || "",
      taglineEn: restaurant.description_en,
      city: localizedCity,
      cityEn: city?.name_en ?? restaurant.location_en,
      area: area?.name_ar ?? null,
      areaEn: area?.name_en ?? null,
      latitude: primaryBranch?.latitude ?? coordinates?.latitude ?? null,
      longitude: primaryBranch?.longitude ?? coordinates?.longitude ?? null,
      googleMapsUrl: primaryBranch?.google_maps_url ?? coordinates?.google_maps_url ?? null,
      workingHours,
      isOpenNow: primaryBranch?.is_open ?? restaurant.is_open_now ?? null,
      branches: branchRows.map((branch) => ({
        id: branch.id,
        name: locale === "en" ? branch.branch_name_en || branch.branch_name_ar : branch.branch_name_ar,
        nameEn: branch.branch_name_en,
        address: locale === "en" ? branch.address_en || branch.address_ar || "" : branch.address_ar ?? "",
        addressEn: branch.address_en,
        area: branch.areas?.name_ar ?? "",
        areaEn: branch.areas?.name_en,
        city: branch.areas?.cities?.name_ar ?? "",
        cityEn: branch.areas?.cities?.name_en,
        latitude: branch.latitude,
        longitude: branch.longitude,
        googleMapsUrl: branch.google_maps_url,
        phone: branch.phone,
        whatsapp: branch.whatsapp,
        workingHours: branch.working_hours,
        isOpen: branch.is_open,
      })),
      averageRating: review ? review.total / review.count : 0,
      reviewCount: review?.count ?? 0,
      restaurantCategoryIds,
      restaurantCategories: categoryLabels,
      priceRangeMin: restaurant.price_range_min,
      priceRangeMax: restaurant.price_range_max,
      createdAt: restaurant.created_at,
      serviceTypes: serviceTypesBySlug.get(restaurant.slug) ?? [],
      cuisine: restaurant.cuisine
        ? [locale === "en" ? restaurant.cuisine_en || restaurant.cuisine : restaurant.cuisine]
        : categoryRows.map((category) => locale === "en" ? category.name_en || category.name : category.name),
      cuisineEn: restaurant.cuisine
        ? [restaurant.cuisine_en]
        : categoryRows.map((category) => category.name_en),
      phoneNumbers: (primaryBranch?.phone ?? restaurant.phone ?? "")
        .split(/[,;|/\n]+/)
        .map((phone: string) => phone.trim())
        .filter(Boolean),
      whatsapp: (primaryBranch?.whatsapp ?? restaurant.whatsapp ?? restaurant.phone)?.replace(/\D/g, ""),
      categories: categoryRows.map((category) => {
        const itemRows = Array.isArray(category.items)
          ? category.items
          : category.items
            ? [category.items]
            : [];
        return {
          title: locale === "en" ? category.name_en || category.name : category.name,
          titleEn: category.name_en,
          items: itemRows
            .filter((item) => item.is_available)
            .map((item) => ({
              name: locale === "en" ? item.name_en || item.name_ar : item.name_ar,
              nameEn: item.name_en,
              desc: (locale === "en" ? item.description_en || item.description_ar : item.description_ar) || undefined,
              descEn: item.description_en,
              image: item.image_url,
              price: item.price,
              mealType: item.meal_type,
              tags: item.tags ?? [],
            })),
        };
      }),
    };
  });

  return { restaurants, coordinatesAvailable: !coordinatesUnavailable };
}
