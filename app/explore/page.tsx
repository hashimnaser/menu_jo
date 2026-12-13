import type { Metadata } from "next";
import Explore from "@/components/Explore";
import { getLocale } from "@/lib/i18n";
import { getRestaurantListings } from "@/lib/restaurant-listings";

export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return {
    title: locale === "ar" ? "استكشف المطاعم في الأردن" : "Explore Restaurants in Jordan",
    description: locale === "ar"
      ? "ابحث عن مطاعم الأردن وصفّها حسب المنيو والتصنيف والموقع والدوام والأسعار."
      : "Discover restaurants in Jordan and filter by menu, category, location, hours, and price.",
    alternates: { canonical: "/explore" },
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
