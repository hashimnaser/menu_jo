import type { Metadata } from "next";
import Explore from "@/components/Explore";
import { getLocale } from "@/lib/i18n";
import { getRestaurantListings } from "@/lib/restaurant-listings";

export const revalidate = 0;

type Props = {
  searchParams?: Record<string, string | string[] | undefined>;
};

function getSearchParam(searchParams: Props["searchParams"], key: string): string {
  const value = searchParams?.[key];
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 80) ?? "";
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await getLocale();
  const cuisine = getSearchParam(searchParams, "cuisine") || getSearchParam(searchParams, "category");
  const city = getSearchParam(searchParams, "city");
  const area = getSearchParam(searchParams, "area");
  const query = getSearchParam(searchParams, "q") || getSearchParam(searchParams, "search");
  const filters = [cuisine, city, area, query].filter(Boolean);
  const title = locale === "ar"
    ? filters.length
      ? `مطاعم ${[cuisine, city, area].filter(Boolean).join(" في ") || query} | MenuJo`
      : "استكشف مطاعم الأردن حسب التصنيف والمدينة | MenuJo"
    : filters.length
      ? `Restaurants ${[cuisine, city, area].filter(Boolean).join(" in ") || query} | MenuJo`
      : "Explore Restaurants by Cuisine and City in Jordan | MenuJo";
  const description = locale === "ar"
    ? filters.length
      ? `اكتشف مطاعم ${[cuisine, city, area, query].filter(Boolean).join("، ")} في الأردن. تصفح المنيوهات والأسعار واختر حسب التصنيف والمدينة والمنطقة.`
      : "ابحث عن مطاعم الأردن وصفّها حسب التصنيف والمدينة والمنطقة، وتصفح المنيوهات والأسعار قبل اختيار المطعم المناسب."
    : filters.length
      ? `Discover restaurants for ${[cuisine, city, area, query].filter(Boolean).join(", ")} in Jordan. Browse menus and prices by cuisine, city, and area.`
      : "Find restaurants across Jordan and filter by cuisine, city, and area. Browse menus and prices to choose the right place.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/explore" },
    openGraph: {
      type: "website",
      url: "/explore",
      siteName: "MenuJo",
      title,
      description,
      locale: locale === "ar" ? "ar_JO" : "en_US",
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function ExplorePage() {
  const locale = await getLocale();
  const { restaurants, coordinatesAvailable } = await getRestaurantListings(locale);
  const isArabic = locale === "ar";

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen">
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-4 sm:px-8 sm:pb-12 sm:pt-6">
        <div className="hero-panel relative mb-4 overflow-hidden rounded-3xl px-5 py-5 text-white shadow-xl shadow-ink/10 sm:px-8 sm:py-6">
          <div aria-hidden="true" className="hero-orb absolute -left-12 -top-20 h-44 w-44 rounded-full" />
          <div className="relative z-10">
            <p className="text-xs font-bold text-turmeric sm:text-sm">{isArabic ? "منيوهات الأردن بين إيديك" : "Jordan menus at your fingertips"}</p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              {isArabic ? "استكشف المطاعم" : "Explore restaurants"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/75">
              {isArabic
                ? "ابحث عن مطعم أو صنف من المنيو، واستخدم الفلاتر لاختيار المكان والوقت والسعر المناسب."
                : "Search for a restaurant or menu item, then filter by location, hours, and price to find the right place."}
            </p>
          </div>
        </div>
        <Explore
          restaurants={restaurants}
          coordinatesAvailable={coordinatesAvailable}
          locale={locale}
          fullPage
        />
      </section>
    </main>
  );
}
