import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { getLocale, localizedValue } from "@/lib/i18n";
import { getOgFonts, loadOgBackgroundImage, satoriText } from "@/lib/og-image";

export const alt = "منيو المطعم على MenuJo";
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
      "name,name_ar,name_en,logo,logo_url,cover_image,cover_url,location,location_en,branches(areas(name_ar,name_en,cities(name_ar,name_en)))",
    )
    .eq("slug", params.slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load OG image restaurant "${params.slug}" from Supabase: ${error.message}`);
  }
  if (!restaurant) notFound();

  const branches = Array.isArray(restaurant.branches)
    ? restaurant.branches
    : restaurant.branches
      ? [restaurant.branches]
      : [];
  const area = branches[0]?.areas;
  const city = area?.cities;
  const region = (area
    ? localizedValue(locale, area.name_ar, area.name_en)
    : city
      ? localizedValue(locale, city.name_ar, city.name_en)
      : localizedValue(locale, restaurant.location ?? "الأردن", restaurant.location_en)).trim();
  const name = localizedValue(locale, restaurant.name_ar ?? restaurant.name, restaurant.name_en).trim();
  const coverImage = restaurant.cover_url ?? restaurant.cover_image;
  const coverBackground = await loadOgBackgroundImage(coverImage);
  const image = coverBackground ?? await loadOgBackgroundImage(restaurant.logo_url ?? restaurant.logo);
  const fonts = await getOgFonts();
  const isArabic = locale === "ar";
  const titleParts = isArabic ? [region, "-", name, "منيو"] : ["Menu", name, "-", region];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "#123a3a",
          color: "#ffffff",
          fontFamily: "IBM Plex Sans Arabic",
          direction: "ltr",
        }}
      >
        {image ? (
          <img
            src={image}
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: coverBackground ? "cover" : "contain",
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(0deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.12) 48%, rgba(0,0,0,0.03) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 38,
            left: 48,
            color: "#ffffff",
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          MenuJo
        </div>
        <div
          style={{
            position: "absolute",
            right: 56,
            left: 56,
            display: "flex",
            bottom: 92,
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "baseline",
            justifyContent: isArabic ? "flex-end" : "flex-start",
            gap: 10,
            color: "#ffffff",
            fontSize: 44,
            lineHeight: 1.25,
            fontWeight: 700,
            direction: "ltr",
            textAlign: isArabic ? "right" : "left",
          }}
        >
          {titleParts.map((part, index) => (
            <span key={index}>{satoriText(part, isArabic)}</span>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            right: 56,
            left: 56,
            bottom: 46,
            display: "flex",
            justifyContent: isArabic ? "flex-end" : "flex-start",
            color: "rgba(255,255,255,0.92)",
            fontSize: 23,
            lineHeight: 1.35,
            direction: "ltr",
            unicodeBidi: "plaintext",
            wordSpacing: "normal",
          }}
        >
          <span>{satoriText(isArabic ? "تصفّح المنيو" : "Explore the menu", isArabic)}</span>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
