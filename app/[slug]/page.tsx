import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Restaurant } from "@/lib/data";
import type { Review } from "@/lib/reviews";
import { getRestaurantMapUrl } from "@/lib/google-maps";
import RestaurantReviews from "@/components/RestaurantReviews";
import RestaurantMenu from "@/components/RestaurantMenu";
import RestaurantActions from "@/components/RestaurantActions";
import TrackedAnchor from "@/components/TrackedAnchor";
import { getLocale, localizedValue, type Locale } from "@/lib/i18n";
import { formatPriceRange, getPriceRange } from "@/lib/price-range";
import {
  getLocalizedRestaurantCategoryLabels,
  getRestaurantCategoryIds,
} from "@/lib/restaurant-categories";
import { getOpeningStatus, hasWorkingHours } from "@/lib/opening-hours";
import { siteUrl } from "@/lib/seo";
import { isSupabaseStorageImage } from "@/lib/images";
import {
  generateRestaurantSeoDescription,
  generateRestaurantSeoTitle,
  resolveRestaurantSeoDescription,
  resolveRestaurantSeoTitle,
} from "@/lib/restaurant-seo";
import RestaurantScrollReset from "./RestaurantScrollReset";
import RestaurantOpeningStatus from "@/components/RestaurantOpeningStatus";

type Props = { params: { slug: string } };

const serviceLabels: Record<string, { ar: string; en: string }> = {
  dine_in: { ar: "محلي", en: "Dine-in" },
  takeaway: { ar: "تيك أوي", en: "Takeaway" },
  delivery: { ar: "توصيل", en: "Delivery" },
};
const restaurantTagClass =
  "inline-flex rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-xs font-medium text-white/70";
const schemaWeekdays = [
  ["sunday", "Sunday"],
  ["monday", "Monday"],
  ["tuesday", "Tuesday"],
  ["wednesday", "Wednesday"],
  ["thursday", "Thursday"],
  ["friday", "Friday"],
  ["saturday", "Saturday"],
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getOpeningHoursSpecification(schedule: unknown) {
  if (!isRecord(schedule)) return [];

  return schemaWeekdays.flatMap(([key, dayOfWeek]) => {
    const hours = schedule[key];
    if (
      !isRecord(hours) ||
      typeof hours.open !== "string" ||
      typeof hours.close !== "string" ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.open) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.close)
    ) return [];

    return [{
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${dayOfWeek}`,
      opens: hours.open,
      closes: hours.close,
    }];
  });
}

function isSafeSocialUrl(value: string | null | undefined, domain: string) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      (url.hostname === domain || url.hostname.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

type RestaurantPageData = Restaurant & {
  seoTitle: string | null;
  seoDescription: string | null;
  seoCategory: string;
  initialReviews: Review[];
  ratingTotal: number;
};

async function getRestaurantUncached(slug: string, locale: Locale = "ar"): Promise<RestaurantPageData | null> {
  const supabase = createClient();
  const [restaurantResult, coordinatesResult, enhancementsResult, seoResult] = await Promise.all([
    supabase
      .from("restaurants")
      .select(
        "id,name,name_ar,name_en,slug,description,description_en,logo,logo_url,cover_image,cover_url,rating,location,location_en,phone,whatsapp,cuisine,cuisine_en,restaurant_categories,restaurant_categories_en,working_hours,is_open_now,is_published,price_range_min,price_range_max,created_at,categories(id,name,name_en,sort_order,restaurant_id,created_at,items(id,name_ar,name_en,description_ar,description_en,price,image_url,meal_type,is_available,category_id,created_at)),branches(id,branch_name_ar,branch_name_en,address_ar,address_en,latitude,longitude,google_maps_url,phone,whatsapp,working_hours,is_open,area_id,areas(id,name_ar,name_en,slug,city_id,cities(id,name_ar,name_en,slug)))",
      )
      .order("sort_order", { referencedTable: "categories", ascending: true })
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("restaurants")
      .select("latitude,longitude,google_maps_url")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("restaurants")
      .select("service_types,instagram_url,facebook_url,tiktok_url")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("restaurants")
      .select("seo_title,seo_description")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle(),
  ]);

  const { data, error } = restaurantResult;
  if (error) {
    throw new Error(`Could not load restaurant "${slug}" from Supabase: ${error.message}`);
  }
  if (!data) return null;

  if (enhancementsResult.error) {
    throw new Error(`Could not load restaurant enhancements "${slug}" from Supabase: ${enhancementsResult.error.message}`);
  }
  if (seoResult.error) {
    throw new Error(`Could not load restaurant SEO fields "${slug}" from Supabase: ${seoResult.error.message}`);
  }

  const coordinatesUnavailable =
    coordinatesResult.error?.code === "42703" &&
    /latitude|longitude|google_maps_url/.test(coordinatesResult.error.message);
  if (coordinatesResult.error && !coordinatesUnavailable) {
    throw new Error(`Could not load restaurant coordinates "${slug}" from Supabase: ${coordinatesResult.error.message}`);
  }

  const [ratingsResult, recentReviewsResult] = await Promise.all([
    supabase
      .from("reviews")
      .select("rating")
      .eq("restaurant_id", data.id),
    supabase
      .from("reviews")
      .select("id,restaurant_id,user_id,author_name,author_avatar,rating,comment,created_at,updated_at")
      .eq("restaurant_id", data.id)
      .order("created_at", { ascending: false })
      .range(0, 14),
  ]);
  if (ratingsResult.error) {
    throw new Error(`Could not load restaurant review ratings "${slug}" from Supabase: ${ratingsResult.error.message}`);
  }
  if (recentReviewsResult.error) {
    throw new Error(`Could not load recent restaurant reviews "${slug}" from Supabase: ${recentReviewsResult.error.message}`);
  }
  const ratings = ratingsResult.data ?? [];
  const reviewCount = ratings.length;
  const ratingTotal = ratings.reduce((total, review) => total + review.rating, 0);
  const averageRating = reviewCount
    ? ratingTotal / reviewCount
    : 0;

  const branchRows = Array.isArray(data.branches)
    ? data.branches
    : data.branches
      ? [data.branches]
      : [];
  const primaryBranch = branchRows[0];
  const branchHasWorkingHours = hasWorkingHours(primaryBranch?.working_hours);
  const workingHours = branchHasWorkingHours ? primaryBranch?.working_hours : data.working_hours;
  const area = primaryBranch?.areas;
  const city = area?.cities;
  const phoneSource = primaryBranch?.phone ?? data.phone ?? "";
  const phoneNumbers = phoneSource
    .split(/[,;|/\n]+/)
    .map((phone: string) => phone.trim().replace(/^["'\[\]]+|["'\[\]]+$/g, ""))
    .filter((phone: string) => /\d/.test(phone));
  const restaurantCategoryIds = getRestaurantCategoryIds([
    ...(data.restaurant_categories ?? []),
    ...(data.restaurant_categories_en ?? []),
    data.cuisine,
    data.cuisine_en,
  ]);

  return {
    id: data.id,
    isPublished: data.is_published,
    slug: data.slug,
    name: localizedValue(locale, data.name, data.name_en),
    nameEn: data.name_en,
    logo: data.logo_url ?? data.logo,
    coverImage: data.cover_url ?? data.cover_image,
    tagline: localizedValue(locale, data.description ?? "", data.description_en),
    taglineEn: data.description_en,
    city: area
      ? `${localizedValue(locale, city?.name_ar ?? "الأردن", city?.name_en)} - ${localizedValue(locale, area.name_ar, area.name_en)}`
      : localizedValue(locale, data.location ?? "الأردن", data.location_en),
    cityEn: city?.name_en ?? data.location_en,
    area: area?.name_ar ?? null,
    areaEn: area?.name_en ?? null,
    latitude: primaryBranch?.latitude ?? coordinatesResult.data?.latitude ?? null,
    longitude: primaryBranch?.longitude ?? coordinatesResult.data?.longitude ?? null,
    googleMapsUrl: primaryBranch?.google_maps_url ?? coordinatesResult.data?.google_maps_url ?? null,
    branches: branchRows.map((branch) => ({
      id: branch.id,
      name: localizedValue(locale, branch.branch_name_ar, branch.branch_name_en),
      nameEn: branch.branch_name_en,
      address: localizedValue(locale, branch.address_ar ?? "", branch.address_en),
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
    cuisine: data.cuisine
      ? [localizedValue(locale, data.cuisine, data.cuisine_en)]
      : data.categories.map((category) => localizedValue(locale, category.name, category.name_en)),
    cuisineEn: data.cuisine ? [data.cuisine_en] : data.categories.map((category) => category.name_en),
    restaurantCategoryIds,
    restaurantCategories: getLocalizedRestaurantCategoryLabels(restaurantCategoryIds, locale),
    phoneNumbers,
    whatsapp: (primaryBranch?.whatsapp ?? data.whatsapp ?? phoneNumbers[0])?.replace(/\D/g, ""),
    priceRangeMin: data.price_range_min,
    priceRangeMax: data.price_range_max,
    averageRating,
    reviewCount,
    ratingTotal,
    initialReviews: recentReviewsResult.data ?? [],
    seoTitle: seoResult.data?.seo_title ?? null,
    seoDescription: seoResult.data?.seo_description ?? null,
    seoCategory: localizedValue(
      locale,
      data.cuisine ?? data.restaurant_categories?.[0] ?? data.categories?.[0]?.name ?? "",
      data.cuisine_en ?? data.restaurant_categories_en?.[0] ?? data.categories?.[0]?.name_en,
    ),
    workingHours,
    isOpenNow: primaryBranch?.is_open ?? data.is_open_now ?? null,
    serviceTypes: enhancementsResult.data?.service_types ?? [],
    instagramUrl: enhancementsResult.data?.instagram_url ?? null,
    facebookUrl: enhancementsResult.data?.facebook_url ?? null,
    tiktokUrl: enhancementsResult.data?.tiktok_url ?? null,
    categories: data.categories.map((category) => ({
      title: localizedValue(locale, category.name, category.name_en),
      titleEn: category.name_en,
      items: (Array.isArray(category.items) ? category.items : category.items ? [category.items] : [])
        .filter((item) => item.is_available)
        .map((item) => ({
          name: localizedValue(locale, item.name_ar, item.name_en),
          nameEn: item.name_en,
          desc: localizedValue(locale, item.description_ar ?? "", item.description_en) || undefined,
          descEn: item.description_en,
          image: item.image_url,
          price: item.price,
          mealType: item.meal_type,
        })),
    })),
  };
}

const getCachedRestaurant = unstable_cache(getRestaurantUncached, ["restaurant-detail"], {
  revalidate: 300,
  tags: ["public-restaurant-data"],
});
const getRestaurant = cache((slug: string, locale: Locale) => getCachedRestaurant(slug, locale));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await getLocale();
  const cachedRestaurant = await getRestaurant(params.slug, locale);
  if (cachedRestaurant) {
    const name = cachedRestaurant.name;
    const location = cachedRestaurant.city;
    const generatedTitle = generateRestaurantSeoTitle({
      locale,
      name,
      branchName: cachedRestaurant.branches?.[0]?.name ?? "",
      location,
      category: cachedRestaurant.seoCategory,
    });
    const title = resolveRestaurantSeoTitle(cachedRestaurant.seoTitle, generatedTitle);
    const generatedDescription = generateRestaurantSeoDescription({
      locale,
      name,
      location,
      category: cachedRestaurant.seoCategory,
      description: cachedRestaurant.tagline,
    });
    const description = resolveRestaurantSeoDescription(cachedRestaurant.seoDescription, generatedDescription);
    const canonicalUrl = `/${encodeURIComponent(params.slug)}`;
    const generatedImageUrl = new URL(
      `${encodeURIComponent(params.slug)}/opengraph-image`,
      `${siteUrl}/`,
    ).toString();
    const coverImage = cachedRestaurant.coverImage;
    const imageUrl = coverImage ? new URL(coverImage, `${siteUrl}/`).toString() : generatedImageUrl;

    return {
      title: { absolute: title },
      description,
      alternates: { canonical: canonicalUrl },
      openGraph: {
        type: "website",
        url: canonicalUrl,
        siteName: "MenuJo",
        title,
        description,
        locale: locale === "ar" ? "ar_JO" : "en_US",
        images: [{ url: imageUrl, width: 1200, height: 630, alt: locale === "ar" ? `منيو وصورة غلاف مطعم ${name}${location ? ` - ${location}` : ""}` : `${name} restaurant menu and cover${location ? ` - ${location}` : ""}` }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  }

  const supabase = createClient();
  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select("name,name_ar,name_en,description,description_en,cover_image,cover_url,location,location_en,cuisine,cuisine_en,restaurant_categories,restaurant_categories_en,seo_title,seo_description,categories(name,name_en),branches(branch_name_ar,branch_name_en,address_ar,address_en,areas(name_ar,name_en,cities(name_ar,name_en)))")
    .eq("slug", params.slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load restaurant metadata "${params.slug}" from Supabase: ${error.message}`);
  }
  if (!restaurant) return {};

  const name = localizedValue(locale, restaurant.name_ar ?? restaurant.name, restaurant.name_en);
  const branchRows = Array.isArray(restaurant.branches)
    ? restaurant.branches
    : restaurant.branches
      ? [restaurant.branches]
      : [];
  const primaryBranch = branchRows[0];
  const branchName = primaryBranch
    ? localizedValue(locale, primaryBranch.branch_name_ar, primaryBranch.branch_name_en).trim()
    : "";
  const area = primaryBranch?.areas;
  const city = area?.cities;
  const branchLocation = [
    city ? localizedValue(locale, city.name_ar, city.name_en) : "",
    area ? localizedValue(locale, area.name_ar, area.name_en) : "",
  ].filter(Boolean).join(" - ");
  const location = branchLocation || localizedValue(locale, restaurant.location ?? "", restaurant.location_en);
  const category = localizedValue(
    locale,
    restaurant.cuisine ?? restaurant.restaurant_categories?.[0] ?? restaurant.categories?.[0]?.name ?? "",
    restaurant.cuisine_en ?? restaurant.restaurant_categories_en?.[0] ?? restaurant.categories?.[0]?.name_en,
  ).trim();
  const generatedTitle = generateRestaurantSeoTitle({ locale, name, branchName, location, category });
  const title = resolveRestaurantSeoTitle(restaurant.seo_title, generatedTitle);
  const generatedDescription = generateRestaurantSeoDescription({
    locale,
    name,
    location,
    category,
    description: localizedValue(locale, restaurant.description ?? "", restaurant.description_en),
  });
  const description = resolveRestaurantSeoDescription(restaurant.seo_description, generatedDescription);
  const canonicalUrl = `/${encodeURIComponent(params.slug)}`;
  const generatedImageUrl = new URL(
    `${encodeURIComponent(params.slug)}/opengraph-image`,
    `${siteUrl}/`,
  ).toString();
  const coverImage = restaurant.cover_url ?? restaurant.cover_image;
  const imageUrl = coverImage ? new URL(coverImage, `${siteUrl}/`).toString() : generatedImageUrl;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      url: canonicalUrl,
      siteName: "MenuJo",
      title,
      description,
      locale: locale === "ar" ? "ar_JO" : "en_US",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: locale === "ar" ? `منيو وصورة غلاف مطعم ${name}${location ? ` - ${location}` : ""}` : `${name} restaurant menu and cover${location ? ` - ${location}` : ""}` }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function MenuPage({ params }: Props) {
  const locale = await getLocale();
  const r = await getRestaurant(params.slug, locale);
  if (!r) notFound();

  const priceRange = getPriceRange(r.categories, r.priceRangeMin, r.priceRangeMax);
  const formattedPriceRange = priceRange ? formatPriceRange(priceRange, locale) : null;
  const canonicalUrl = new URL(`/${encodeURIComponent(r.slug)}`, `${siteUrl}/`).toString();
  const imageUrl = r.coverImage ?? r.logo;
  const schemaImage = imageUrl ? new URL(imageUrl, `${siteUrl}/`).toString() : undefined;
  const [cityName, ...areaParts] = r.city.split(" - ");
  const structuredPriceRange = priceRange
    ? `JOD ${priceRange.minimum} - JOD ${priceRange.maximum}`
    : undefined;
  const openingHours = getOpeningHoursSpecification(r.workingHours);
  const aggregateRating =
    typeof r.reviewCount === "number" &&
    r.reviewCount > 0 &&
    typeof r.averageRating === "number"
      ? {
        "@type": "AggregateRating",
        ratingValue: r.averageRating,
        reviewCount: r.reviewCount,
      }
      : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Restaurant",
        "@id": `${canonicalUrl}#restaurant`,
        url: canonicalUrl,
        name: r.name,
        ...(schemaImage ? { image: [schemaImage] } : {}),
        ...(r.cuisine.length ? { servesCuisine: r.cuisine } : {}),
        ...(r.phoneNumbers?.[0] ? { telephone: r.phoneNumbers[0] } : {}),
        ...(structuredPriceRange ? { priceRange: structuredPriceRange } : {}),
        address: {
          "@type": "PostalAddress",
          ...(r.branches?.[0]?.address ? { streetAddress: r.branches[0].address } : {}),
          addressLocality: areaParts.join(" - ") || r.branches?.[0]?.area || r.city,
          addressRegion: cityName || r.city,
          addressCountry: "JO",
        },
        ...(openingHours.length ? { openingHoursSpecification: openingHours } : {}),
        ...(aggregateRating ? { aggregateRating } : {}),
        hasMenu: {
          "@type": "Menu",
          name: locale === "ar" ? `منيو ${r.name}` : `${r.name} menu`,
          hasMenuSection: r.categories.map((category) => ({
            "@type": "MenuSection",
            name: category.title,
            hasMenuItem: category.items.map((item) => ({
              "@type": "MenuItem",
              name: item.name,
              ...(item.desc ? { description: item.desc } : {}),
              ...(item.image ? { image: new URL(item.image, `${siteUrl}/`).toString() } : {}),
              offers: { "@type": "Offer", price: item.price, priceCurrency: "JOD" },
            })),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: locale === "ar" ? "الرئيسية" : "Home",
            item: `${siteUrl}/`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: r.name,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };
  const mapUrl = getRestaurantMapUrl(r);
  const openingStatus = getOpeningStatus(r.workingHours, r.isOpenNow);
  const restaurantCategories = r.restaurantCategories ?? [];
  const serviceTypes = r.serviceTypes ?? [];
  const socialLinks = [
    { href: r.instagramUrl, domain: "instagram.com", label: "Instagram", icon: "ig" },
    { href: r.facebookUrl, domain: "facebook.com", label: "Facebook", icon: "f" },
    { href: r.tiktokUrl, domain: "tiktok.com", label: "TikTok", icon: "♪" },
  ].filter((social): social is typeof social & { href: string } =>
    isSafeSocialUrl(social.href, social.domain),
  );

  return (
    <main className="min-h-screen px-5 pb-16">
      <RestaurantScrollReset slug={params.slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="mx-auto max-w-4xl">
        <section className="mt-3 overflow-hidden rounded-[2rem] border border-white/10 bg-surface shadow-xl shadow-black/20">
          <div className="restaurant-art relative flex aspect-[2/1] items-center justify-center overflow-hidden bg-slate-950/70">
            {r.coverImage ? (
              <Image
                src={r.coverImage}
                alt={locale === "ar" ? `منيو وصورة غلاف مطعم ${r.name}${r.city ? ` - ${r.city}` : ""}${r.restaurantCategories?.[0] ? ` - ${r.restaurantCategories[0]}` : ""}` : `${r.name} restaurant menu and cover${r.city ? ` - ${r.city}` : ""}${r.restaurantCategories?.[0] ? ` - ${r.restaurantCategories[0]}` : ""}`}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 896px"
                unoptimized={!isSupabaseStorageImage(r.coverImage)}
                className="absolute inset-0 z-10 object-cover"
              />
            ) : (
              <span aria-hidden="true" className="relative z-10 text-6xl opacity-70">🍽️</span>
            )}
          </div>
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{r.name}</h1>
                <div className="mt-2 flex items-center gap-2">
                  {r.reviewCount ? (
                    <span
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-turmeric/20 bg-turmeric/[0.07] px-3 py-1 text-sm font-semibold text-white/90"
                    dir="ltr"
                    aria-label={
                      r.reviewCount
                        ? locale === "ar"
                          ? `التقييم ${r.averageRating?.toFixed(1)} من 5، ${r.reviewCount} تقييم`
                          : `Rating ${r.averageRating?.toFixed(1)} out of 5, ${r.reviewCount} reviews`
                        : locale === "ar"
                          ? "لا توجد تقييمات بعد"
                          : "No reviews yet"
                    }
                  >
                    <span aria-hidden="true" className="text-turmeric">★</span>
                    <span className="tabular-nums">{r.reviewCount ? r.averageRating?.toFixed(1) : "—"}</span>
                    <span className="text-xs font-medium text-white/50">({r.reviewCount ?? 0})</span>
                    </span>
                  ) : (
                    <TrackedAnchor
                      href="#reviews"
                      restaurantId={r.id}
                      eventType="rating"
                      eventTarget="summary"
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-turmeric/25 bg-turmeric/10 px-3 py-1 text-xs font-semibold text-turmeric transition hover:bg-turmeric/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-turmeric"
                    >
                      <span aria-hidden="true">★</span>
                      {locale === "ar" ? "كن أول من يقيّم" : "Be the first to review"}
                    </TrackedAnchor>
                  )}
                  {formattedPriceRange && (
                    <span
                      className="inline-flex shrink-0 whitespace-nowrap rounded-full border border-turmeric/25 bg-turmeric/10 px-2.5 py-1 text-xs font-bold tabular-nums text-turmeric sm:px-3 sm:py-1.5 sm:text-sm"
                      dir="ltr"
                      aria-label={locale === "ar" ? `نطاق أسعار الوجبات الفردية ${formattedPriceRange}` : `Individual meal price range ${formattedPriceRange}`}
                    >
                      {formattedPriceRange}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {r.tagline && (
              <p className="mt-3 line-clamp-2 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
                {r.tagline}
              </p>
            )}
            {restaurantCategories.length > 0 && (
              <div role="group" className="mt-4 flex flex-wrap gap-2" aria-label={locale === "ar" ? "تصنيفات المطعم" : "Restaurant categories"}>
                {restaurantCategories.map((category, index) => (
                  <span key={`${category}-${index}`} className={restaurantTagClass}>
                    {category}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-4">
              {mapUrl ? (
                <TrackedAnchor
                  href={mapUrl}
                  restaurantId={r.id}
                  eventType="location"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-white/70 transition hover:text-turmeric hover:underline hover:underline-offset-4"
                  aria-label={locale === "ar" ? `عرض موقع ${r.name} على خرائط Google` : `View ${r.name} on Google Maps`}
                >
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 shrink-0 fill-current">
                    <path d="M10 1.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5 6.2 10.2 6.2 10.2s6.2-5.7 6.2-10.2A6.2 6.2 0 0 0 10 1.8Zm0 8.5a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
                  </svg>
                  {r.city}
                  <span aria-hidden="true" className="text-xs">↗</span>
                </TrackedAnchor>
              ) : (
                <p className="inline-flex items-center gap-2 text-sm text-white/70">
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-current">
                    <path d="M10 1.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5 6.2 10.2 6.2 10.2s6.2-5.7 6.2-10.2A6.2 6.2 0 0 0 10 1.8Zm0 8.5a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
                  </svg>
                  {r.city}
                </p>
              )}
            </div>
            <RestaurantOpeningStatus
              workingHours={r.workingHours}
              fallbackIsOpen={r.isOpenNow ?? null}
              initialStatus={openingStatus}
              locale={locale}
            />
            {serviceTypes.length > 0 && (
              <div
                role="group"
                className="mt-4 flex flex-wrap items-center gap-y-1 text-xs text-white/55"
                aria-label={locale === "ar" ? "خيارات الخدمة" : "Service options"}
              >
                {serviceTypes.map((service, index) => {
                  const label = serviceLabels[service];
                  if (!label) return null;
                  return (
                    <span key={service} className="inline-flex items-center">
                      <span className="inline-flex items-center gap-1.5">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0 fill-none stroke-current" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                          {service === "dine_in" ? (
                            <>
                              <circle cx="10" cy="10" r="6" />
                              <circle cx="10" cy="10" r="2.5" />
                            </>
                          ) : service === "takeaway" ? (
                            <>
                              <path d="M5 7h10l1 10H4L5 7Z" />
                              <path d="M7 7V5a3 3 0 0 1 6 0v2" />
                            </>
                          ) : (
                            <>
                              <circle cx="5" cy="14" r="2" />
                              <circle cx="15" cy="14" r="2" />
                              <path d="M7 14h5l2-5h-3l1 3H8L6 9H3" />
                            </>
                          )}
                        </svg>
                        {locale === "ar" ? label.ar : label.en}
                      </span>
                      {index < serviceTypes.length - 1 && (
                        <span aria-hidden="true" className="mx-2 text-white/20">·</span>
                      )}
                    </span>
                  );
                })}
              </div>
            )}
            <div className="mt-5">
              <RestaurantActions
                restaurantId={r.id}
                restaurantName={r.name}
                phoneNumbers={r.phoneNumbers ?? []}
                whatsapp={r.whatsapp}
                locale={locale}
              />
            </div>
            {socialLinks.length > 0 && (
              <nav className="mt-4 flex items-center gap-2" aria-label={locale === "ar" ? "حسابات التواصل الاجتماعي" : "Social media"}>
                {socialLinks.map((social) => (
                  <TrackedAnchor
                    key={social.domain}
                    href={social.href}
                    restaurantId={r.id}
                    eventType="social"
                    eventTarget={social.domain.replace(".com", "")}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-slate-900/50 text-sm font-bold text-white/75 transition hover:border-turmeric/50 hover:text-turmeric"
                  >
                    {social.icon}
                  </TrackedAnchor>
                ))}
              </nav>
            )}
          </div>
        </section>

        <RestaurantMenu categories={r.categories} locale={locale} restaurantName={r.name} />

        <RestaurantReviews
          key={r.id}
          restaurantId={r.id}
          locale={locale}
          initialReviews={r.initialReviews}
          reviewCount={r.reviewCount ?? 0}
          ratingTotal={r.ratingTotal}
        />
      </div>
    </main>
  );
}
