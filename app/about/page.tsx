import type { Metadata } from "next";
import Link from "next/link";
import { getLocale } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = locale === "ar"
    ? "عن MenuJo | منيوهات وأسعار مطاعم الأردن"
    : "About MenuJo | Restaurant Menus and Prices in Jordan";
  const description = locale === "ar"
    ? "تعرّف على MenuJo، دليل منيوهات وأسعار مطاعم الأردن، وكيف نسهّل اكتشاف المطاعم للزوار وأصحاب المشاريع."
    : "Learn about MenuJo, Jordan's restaurant menu and price guide, and how we help diners and restaurant owners.";

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/about" },
    openGraph: {
      type: "website",
      url: "/about",
      siteName: "MenuJo",
      title,
      description,
      locale: locale === "ar" ? "ar_JO" : "en_US",
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const isArabic = locale === "ar";

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="min-h-screen">
      <div className="mx-auto max-w-6xl px-5 pb-12 pt-6 sm:px-8 sm:pb-16 sm:pt-10">
        <section className="hero-panel relative overflow-hidden rounded-[2rem] px-6 py-9 text-white shadow-2xl shadow-ink/10 sm:px-12 sm:py-14">
          <div aria-hidden="true" className="hero-orb absolute -left-12 -top-20 h-64 w-64 rounded-full" />
          <div aria-hidden="true" className="hero-orb hero-orb-small absolute bottom-[-4rem] left-[30%] h-40 w-40 rounded-full" />
          <div className="relative z-10 max-w-3xl">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm text-white/90 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-turmeric" />
              {isArabic ? "دليل مطاعم الأردن" : "Jordan restaurant guide"}
            </span>
            <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
              {isArabic
                ? "MenuJo دليلك لمنيوهات وأسعار مطاعم الأردن"
                : "MenuJo: your guide to restaurant menus and prices in Jordan"}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-white/80 sm:text-lg">
              {isArabic
                ? "بدأنا من إربد، ونتطلع للتوسع إلى مدن الأردن. نجمع المنيوهات والأسعار المحدثة بالدينار الأردني ومعلومات المطاعم الأساسية في مكان واحد، لتصل لما تبحث عنه بسرعة وبسهولة."
                : "Starting in Irbid and growing to more Jordanian cities, we bring menus, prices in Jordanian dinars, and essential restaurant information together in one place—quickly and simply."}
            </p>
          </div>
        </section>

        <section className="mt-10 sm:mt-14" aria-labelledby="diners-heading">
          <div className="mb-5">
            <p className="text-sm font-bold text-turmeric">{isArabic ? "للزائر" : "For diners"}</p>
            <h2 id="diners-heading" className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              {isArabic ? "كل ما تحتاجه لتختار بسهولة" : "Everything you need to choose with confidence"}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: isArabic ? "منيو واضح وسريع" : "Clear menus, quickly",
                body: isArabic
                  ? "استعرض المنيوهات والأصناف والأسعار بوضوح قبل ما تقرر."
                  : "Browse menus, dishes, and prices clearly before you decide.",
              },
              {
                title: isArabic ? "ابحث بالطريقة اللي تناسبك" : "Find your way",
                body: isArabic
                  ? "ابحث باسم المطعم أو تصفح حسب التصنيف، واكتشف الخيارات القريبة منك."
                  : "Search by restaurant name, browse by category, or discover nearby options.",
              },
              {
                title: isArabic ? "تفاصيل المطعم في مكان واحد" : "Restaurant details in one place",
                body: isArabic
                  ? "تعرّف على الفروع ومواعيد العمل ومعلومات التواصل، وتواصل مباشرة مع المطعم."
                  : "Find branches, opening hours, and contact details, then get in touch directly.",
              },
            ].map((item, index) => (
              <article key={item.title} className="rounded-3xl border border-white/[0.08] bg-surface p-5 shadow-sm shadow-black/20 sm:p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-turmeric/15 text-sm font-bold text-turmeric">
                  0{index + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink/65">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-[2rem] border border-turmeric/15 bg-surface p-6 sm:mt-14 sm:p-9" aria-labelledby="restaurants-heading">
          <p className="text-sm font-bold text-turmeric">{isArabic ? "لأصحاب المطاعم والمشاريع الغذائية" : "For restaurants and food businesses"}</p>
          <h2 id="restaurants-heading" className="mt-1 text-2xl font-bold text-ink sm:text-3xl">
            {isArabic ? "حضور رقمي مرتب يسهل مشاركته" : "A polished online presence, easy to share"}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <p className="rounded-2xl bg-surface-raised p-5 text-sm leading-7 text-ink/70">
              {isArabic
                ? "اعرض أصنافك وأسعارك ومعلومات مطعمك الأساسية بوضوح، واجعلها متاحة للعملاء الجدد في صفحة سهلة التصفح."
                : "Present your dishes, prices, and essential restaurant details clearly on a page that is easy for new customers to browse."}
            </p>
            <p className="rounded-2xl bg-surface-raised p-5 text-sm leading-7 text-ink/70">
              {isArabic
                ? "شارك صفحة مطعمك بسهولة عبر رابط مباشر على واتساب أو منصات التواصل، وخلّي الوصول لمنيوك أبسط."
                : "Share your restaurant page with a direct link on WhatsApp or social media, and make your menu easier to reach."}
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.035] p-5 sm:mt-8 sm:p-7" aria-labelledby="note-heading">
          <h2 id="note-heading" className="text-lg font-bold text-white">
            {isArabic ? "ملاحظة حول تحديث المعلومات" : "A note about information updates"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-white/65">
            {isArabic
              ? "نعمل على تحديث المنيوهات والأسعار ومواعيد العمل بشكل دوري، لكن قد تختلف أحياناً عن المتوفر في الفرع أو وقت زيارتك. تصفّح المطاعم وشارك صفحاتها مع من تحب."
              : "We update menus, prices, and opening hours regularly, but they may occasionally differ from what is available at a branch or during your visit. Explore restaurants and share their pages with others."}
          </p>
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/explore"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-turmeric px-6 py-3 font-bold text-[#241300] shadow-lg shadow-turmeric/15 transition hover:-translate-y-0.5 hover:bg-[#FFB52E]"
          >
            {isArabic ? "استكشف المطاعم" : "Explore restaurants"}
            <span aria-hidden="true">{isArabic ? "←" : "→"}</span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/15 px-6 py-3 font-semibold text-white/85 transition hover:border-turmeric/50 hover:text-turmeric"
          >
            {isArabic ? "الصفحة الرئيسية" : "Home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
