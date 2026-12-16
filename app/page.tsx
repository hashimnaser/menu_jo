import type { Metadata } from "next";
import Explore from "@/components/Explore";
import Link from "next/link";
import { getLocale } from "@/lib/i18n";
import { getRestaurantListings } from "@/lib/restaurant-listings";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = locale === "ar"
    ? "منيوهات وأسعار مطاعم الأردن | مطاعم عمّان وإربد | MenuJo"
    : "Restaurant Menus and Prices in Jordan | Amman & Irbid | MenuJo";
  const description = locale === "ar"
    ? "تصفح منيوهات وأسعار مطاعم الأردن في عمّان وإربد، واكتشف المطاعم والأطباق وأسعارها بالدينار الأردني على MenuJo."
    : "Explore restaurant menus and prices in Amman, Irbid, and across Jordan. Discover dishes and prices in Jordanian dinars on MenuJo.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: "MenuJo",
      title,
      description,
      locale: locale === "ar" ? "ar_JO" : "en_US",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "MenuJo - دليل منيوهات وأسعار مطاعم الأردن" }],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

export default async function Home() {
  const locale = await getLocale();
  const { restaurants, coordinatesAvailable } = await getRestaurantListings(locale);

  return (
    <main className="min-h-screen overflow-x-clip">
      <section id="top" className="mx-auto max-w-6xl px-5 pb-8 pt-5 sm:px-8 sm:pt-10">
        <div className="hero-panel relative overflow-hidden rounded-[2rem] px-6 py-8 text-white shadow-2xl shadow-ink/10 sm:px-12 sm:py-14">
          <div aria-hidden="true" className="hero-orb absolute -left-12 -top-20 h-64 w-64 rounded-full" />
          <div aria-hidden="true" className="hero-orb hero-orb-small absolute bottom-[-4rem] left-[30%] h-40 w-40 rounded-full" />
          <div className="relative z-10 max-w-2xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm text-white/90 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-turmeric" />
              {locale === "ar" ? "منيوهات الأردن بين إيديك" : "Discover restaurants near you"}
            </span>
            <h1 className="max-w-xl text-[2rem] font-bold leading-[1.25] tracking-tight text-balance sm:text-5xl sm:leading-[1.3]">
              {locale === "ar" ? "كل المنيوهات" : "Every menu"}
              <br />
              <span className="text-turmeric">{locale === "ar" ? "اللي بتحبها، بمكان واحد." : "you love, all in one place."}</span>
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
              {locale === "ar"
                ? "تصفّح الوجبات والأسعار المحدثة، واطلب مباشرة بكل سهولة."
                : "Find nearby restaurants, browse menus and prices, and choose what you’re craving today."}
            </p>
            <Link
              href="/explore"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-turmeric px-5 py-3 font-bold text-[#241300] shadow-lg shadow-turmeric/20 transition hover:-translate-y-0.5 hover:bg-[#FFB52E]"
            >
              {locale === "ar" ? "تصفّح المطاعم" : "Explore restaurants"}
              <span aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
            </Link>
          </div>
        </div>

        <div id="restaurants" className="scroll-mt-8 pt-8 sm:pt-10">
          <div className="mb-5">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{locale === "ar" ? "وين حابب تطلب اليوم؟" : "Explore restaurants"}</h2>
            <p className="mt-1.5 text-sm text-ink/60 sm:text-base">{locale === "ar" ? "منيوهات وأسعار واضحة، قبل ما تقرر." : "Clear menus and prices, before you decide."}</p>
          </div>
          <Explore restaurants={restaurants} coordinatesAvailable={coordinatesAvailable} locale={locale} />
        </div>
      </section>
      <footer className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 pb-8 pt-4 text-center text-xs text-ink/45 sm:flex-row sm:px-8 sm:text-start">
        <span>{locale === "ar" ? "MenU — اكتشف الطعم اللي بتحبه." : "MenU — Discover the flavors you love."}</span>
        <Link href="/about" className="font-semibold text-turmeric transition hover:text-[#FFB52E]">
          {locale === "ar" ? "عن الموقع" : "About"}
        </Link>
      </footer>
    </main>
  );
}
