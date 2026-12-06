import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { getLocalizedRestaurantCategoryLabels, getRestaurantCategoryIds } from "@/lib/restaurant-categories";
import { createClient } from "@/lib/supabase/server";
import { getLocale, localizedValue } from "@/lib/i18n";
import { getOgFonts, loadOgBackgroundImage, satoriText } from "@/lib/og-image";

export const alt = "منيو وتفاصيل المطعم على MenuJo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 0;

type Props = { params: { slug: string } };

export default async function OpenGraphImage({ params }: Props) {
  const locale = await getLocale();
  const supabase = createClient();
  const { data: restaurant, error } = await supabase
    .from("restaurants")
    .select(
      "id,name,name_ar,name_en,logo,logo_url,cover_image,cover_url,location,location_en,cuisine,cuisine_en,restaurant_categories,restaurant_categories_en,categories(name,name_en),branches(areas(name_ar,name_en,cities(name_ar,name_en)))",
    )
    .eq("slug", params.slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load OG image restaurant "${params.slug}" from Supabase: ${error.message}`);
  }
  if (!restaurant) notFound();

  const { data: reviews, error: reviewsError } = await supabase
    .from("reviews")
    .select("rating")
    .eq("restaurant_id", restaurant.id);
  if (reviewsError) {
    throw new Error(`Could not load OG image reviews for "${params.slug}" from Supabase: ${reviewsError.message}`);
  }

  const name = localizedValue(locale, restaurant.name_ar ?? restaurant.name, restaurant.name_en);
  const branchRows = Array.isArray(restaurant.branches)
    ? restaurant.branches
    : restaurant.branches
      ? [restaurant.branches]
      : [];
  const primaryBranch = branchRows[0];
  const area = primaryBranch?.areas;
  const city = area?.cities;
  const location = [
    city ? localizedValue(locale, city.name_ar, city.name_en) : "",
    area ? localizedValue(locale, area.name_ar, area.name_en) : "",
  ].filter(Boolean).join(" - ") || localizedValue(locale, restaurant.location ?? "الأردن", restaurant.location_en);
  const categoryIds = getRestaurantCategoryIds([
    ...(restaurant.restaurant_categories ?? []),
    ...(restaurant.restaurant_categories_en ?? []),
    restaurant.cuisine,
    restaurant.cuisine_en,
  ]);
  const knownCategories = getLocalizedRestaurantCategoryLabels(categoryIds, locale);
  const categories = (knownCategories.length
    ? knownCategories
    : [
      ...(restaurant.cuisine ? [localizedValue(locale, restaurant.cuisine, restaurant.cuisine_en)] : []),
      ...restaurant.categories.map((category) => localizedValue(locale, category.name, category.name_en)),
    ]).filter(Boolean).slice(0, 4);
  const reviewCount = reviews.length;
  const averageRating = reviewCount
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviewCount
    : 0;
  const backgroundImage = await loadOgBackgroundImage(
    restaurant.cover_url ?? restaurant.cover_image ?? restaurant.logo_url ?? restaurant.logo,
  );
  const fonts = await getOgFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 64px",
          color: "#ffffff",
          background: backgroundImage
            ? "#071a2c"
            : "linear-gradient(125deg, #071a2c 0%, #10394a 58%, #087458 100%)",
          fontFamily: "IBM Plex Sans Arabic",
          direction: "ltr",
        }}
      >
        {backgroundImage ? (
          <>
            <img
              src={backgroundImage}
              alt=""
              style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(90deg, rgba(5, 15, 24, 0.94) 0%, rgba(5, 15, 24, 0.76) 58%, rgba(5, 15, 24, 0.42) 100%)",
              }}
            />
          </>
        ) : null}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
              direction: "ltr",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            <span style={{ width: 11, height: 11, borderRadius: 6, background: "#25d39a" }} />
            <span>MenuJo</span>
          </div>
          <div
            style={{
              display: "block",
              direction: locale === "ar" ? "rtl" : "ltr",
              textAlign: locale === "ar" ? "right" : "left",
              unicodeBidi: "plaintext",
              color: "#e5f4ed",
              fontSize: 18,
            }}
          >
            {satoriText(locale === "ar" ? "دليل مطاعم الأردن" : "Jordan Restaurant Guide", locale === "ar")}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: locale === "ar" ? "flex-end" : "flex-start",
            gap: 18,
            maxWidth: 890,
            width: "100%",
            zIndex: 1,
          }}
        >
          <div
            style={{
              display: "block",
              width: "100%",
              direction: locale === "ar" ? "rtl" : "ltr",
              textAlign: locale === "ar" ? "right" : "left",
              unicodeBidi: "plaintext",
              fontSize: 58,
              lineHeight: 1.3,
              fontWeight: 700,
              maxWidth: 880,
            }}
          >
            {satoriText(name, locale === "ar")}
          </div>
          <div
            style={{
              display: "block",
              width: "100%",
              direction: locale === "ar" ? "rtl" : "ltr",
              textAlign: locale === "ar" ? "right" : "left",
              unicodeBidi: "plaintext",
              color: "#e5e7eb",
              fontSize: 24,
            }}
          >
            {satoriText(location, locale === "ar")}
          </div>
          {categories.length ? (
            <div
              style={{
                display: "block",
                width: "100%",
                direction: locale === "ar" ? "rtl" : "ltr",
                textAlign: locale === "ar" ? "right" : "left",
                unicodeBidi: "plaintext",
                color: "#c5d2dc",
                fontSize: 21,
              }}
            >
              {satoriText(categories.join(" • "), locale === "ar")}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", zIndex: 1 }}>
          {reviewCount > 0 ? (
            <div
              style={{
                display: "flex",
                direction: "ltr",
                alignItems: "center",
                gap: 10,
                border: "1px solid rgba(255,255,255,0.24)",
                borderRadius: 999,
                padding: "11px 22px",
                background: "rgba(3, 10, 16, 0.42)",
                fontSize: 21,
                fontWeight: 700,
              }}
            >
              <span style={{ width: 10, height: 10, borderRadius: 5, background: "#f8c451" }} />
              <span>{averageRating.toFixed(1)}</span>
              <span
                style={{
                  direction: locale === "ar" ? "rtl" : "ltr",
                  textAlign: locale === "ar" ? "right" : "left",
                  unicodeBidi: "plaintext",
                  color: "#e5e7eb",
                  fontWeight: 400,
                }}
              >
                {satoriText(
                  locale === "ar" ? `${reviewCount} تقييم` : `${reviewCount} reviews`,
                  locale === "ar",
                )}
              </span>
            </div>
          ) : (
            <div
              style={{
                display: "block",
                direction: locale === "ar" ? "rtl" : "ltr",
                textAlign: locale === "ar" ? "right" : "left",
                unicodeBidi: "plaintext",
                border: "1px solid rgba(94, 231, 177, 0.55)",
                borderRadius: 999,
                padding: "11px 22px",
                background: "rgba(6, 70, 56, 0.62)",
                color: "#d1fae5",
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              {satoriText(
                locale === "ar" ? "تصفّح المنيو الكامل" : "Explore the full menu",
                locale === "ar",
              )}
            </div>
          )}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
