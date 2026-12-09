"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const eventTypes = [
  { value: "call", ar: "اتصال", en: "Call" },
  { value: "whatsapp", ar: "واتساب", en: "WhatsApp" },
  { value: "share", ar: "مشاركة", en: "Share" },
  { value: "social", ar: "التواصل الاجتماعي", en: "Social" },
  { value: "language", ar: "تغيير اللغة", en: "Language change" },
  { value: "rating", ar: "التقييم", en: "Rating" },
  { value: "location", ar: "الموقع", en: "Location" },
  { value: "page_view", ar: "زيارة صفحة", en: "Page visit" },
] as const;
type EventType = (typeof eventTypes)[number]["value"];
type Counts = Record<EventType, number>;

const eventTargets = [
  { value: "instagram", ar: "إنستغرام", en: "Instagram" },
  { value: "facebook", ar: "فيسبوك", en: "Facebook" },
  { value: "tiktok", ar: "تيك توك", en: "TikTok" },
  { value: "ar", ar: "العربية", en: "Arabic" },
  { value: "en", ar: "الإنجليزية", en: "English" },
  { value: "summary", ar: "رابط التقييم أعلى الصفحة", en: "Top-of-page rating link" },
  { value: "form", ar: "فتح نموذج التقييم", en: "Open rating form" },
] as const;

type RestaurantOption = { id: string; name: string; name_ar: string | null; name_en: string | null; slug: string };
type AnalyticsEvent = {
  id: string;
  restaurant_id: string;
  event_type: EventType;
  event_target: string | null;
  created_at: string;
};
type AnalyticsResponse = {
  restaurants?: RestaurantOption[];
  events?: AnalyticsEvent[];
  counts?: Counts;
  total?: number;
  page?: number;
  pageSize?: number;
  error?: string;
};

const emptyCounts: Counts = {
  call: 0,
  whatsapp: 0,
  share: 0,
  social: 0,
  language: 0,
  rating: 0,
  location: 0,
  page_view: 0,
};
const fieldClass = "w-full min-w-0 rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white";

const copy = {
  ar: {
    workspace: "مساحة العمل",
    title: "قراءات التفاعل",
    description: "تابع نقرات الأزرار وزيارات صفحات المطاعم ووقت كل تفاعل، وفلتر النتائج حسب المطعم أو نوع التفاعل.",
    restaurant: "المطعم",
    allRestaurants: "كل المطاعم",
    interactionType: "نوع التفاعل",
    allTypes: "كل التفاعلات",
    target: "التفصيل",
    allTargets: "كل التفاصيل",
    summary: "إجمالي القراءات",
    summaryHint: "اضغط على النوع لعرض سجلاته",
    log: "سجل التفاعلات والزيارات",
    restaurantFallback: "مطعم",
    time: "الوقت (عمّان)",
    previous: "السابق",
    next: "التالي",
    page: (current: number, total: number) => `صفحة ${current} من ${total}`,
    loading: "جارٍ التحميل...",
    loadingEvents: "جارٍ تحميل القراءات...",
    empty: "لا توجد قراءات مطابقة لهذه الفلاتر.",
    readCount: (total: number) => `${total} قراءة`,
    fetchError: "تعذر تحميل قراءات التفاعل.",
    migrationError: "قاعدة البيانات تحتاج إلى تحديث التحليلات. شغّل supabase/restaurant_analytics_click_tracking.sql ثم أعد تحميل الصفحة.",
  },
  en: {
    workspace: "Workspace",
    title: "Interaction analytics",
    description: "Track button clicks and restaurant page visits, including when they happened. Filter by restaurant or interaction type.",
    restaurant: "Restaurant",
    allRestaurants: "All restaurants",
    interactionType: "Interaction type",
    allTypes: "All interactions",
    target: "Details",
    allTargets: "All details",
    summary: "Total interactions",
    summaryHint: "Select a type to view its records",
    log: "Interactions and visits",
    restaurantFallback: "Restaurant",
    time: "Time (Amman)",
    previous: "Previous",
    next: "Next",
    page: (current: number, total: number) => `Page ${current} of ${total}`,
    loading: "Loading...",
    loadingEvents: "Loading analytics...",
    empty: "No records match these filters.",
    readCount: (total: number) => `${total} records`,
    fetchError: "Could not load interaction analytics.",
    migrationError: "The analytics database update is required. Run supabase/restaurant_analytics_click_tracking.sql, then reload this page.",
  },
} as const;

function getEventLabel(eventType: EventType, locale: Locale) {
  const event = eventTypes.find((item) => item.value === eventType);
  return event ? event[locale] : eventType;
}

function getTargetLabel(target: string | null, locale: Locale) {
  return eventTargets.find((item) => item.value === target)?.[locale] ?? "—";
}

function formatEventTime(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-GB", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

function getRestaurantName(restaurant: RestaurantOption, locale: Locale) {
  return (locale === "ar" ? restaurant.name_ar : restaurant.name_en)?.trim()
    || (locale === "ar" ? "مطعم" : "Restaurant");
}

export default function AdminAnalytics({ locale }: { locale: Locale }) {
  const text = copy[locale];
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [restaurantId, setRestaurantId] = useState("");
  const [eventType, setEventType] = useState("");
  const [eventTarget, setEventTarget] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (restaurantId) params.set("restaurantId", restaurantId);
    if (eventType) params.set("eventType", eventType);
    if (eventTarget) params.set("eventTarget", eventTarget);

    setLoading(true);
    setError("");
    void fetch(`/api/admin/analytics?${params}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as AnalyticsResponse;
        if (result.restaurants) setRestaurants(result.restaurants);
        if (result.events) setEvents(result.events);
        if (result.counts) setCounts(result.counts);
        if (typeof result.pageSize === "number") setPageSize(result.pageSize);
        if (typeof result.total === "number") setTotal(result.total);
        if (!response.ok) {
          const error = result.error?.includes("تحتاج إلى تحديث التحليلات")
            ? text.migrationError
            : result.error ?? text.fetchError;
          throw new Error(error);
        }
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : text.fetchError);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [restaurantId, eventType, eventTarget, page, text.fetchError, text.migrationError]);

  const selectedRestaurant = restaurants.find((restaurant) => restaurant.id === restaurantId);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 sm:pb-16 sm:pt-10" dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="mb-5 sm:mb-6">
        <p className="text-sm font-bold text-amber-300">{text.workspace}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{text.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{text.description}</p>
      </header>

      <section className="rounded-3xl border border-white/10 bg-slate-800/70 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
          <label className="col-span-2 grid min-w-0 gap-1.5 text-sm font-medium text-slate-200 sm:col-span-1 sm:gap-2">
            {text.restaurant}
            <select
              value={restaurantId}
              onChange={(event) => {
                setRestaurantId(event.target.value);
                setPage(0);
              }}
              className={fieldClass}
            >
              <option value="">{text.allRestaurants}</option>
              {restaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {getRestaurantName(restaurant, locale)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200 sm:gap-2">
            {text.interactionType}
            <select
              value={eventType}
              onChange={(event) => {
                setEventType(event.target.value);
                setPage(0);
              }}
              className={fieldClass}
            >
              <option value="">{text.allTypes}</option>
              {eventTypes.map((item) => <option key={item.value} value={item.value}>{item[locale]}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200 sm:gap-2">
            {text.target}
            <select
              value={eventTarget}
              onChange={(event) => {
                setEventTarget(event.target.value);
                setPage(0);
              }}
              className={fieldClass}
            >
              <option value="">{text.allTargets}</option>
              {eventTargets.map((item) => <option key={item.value} value={item.value}>{item[locale]}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="mt-5" aria-label={text.summary}>
        <div className="mb-2 flex flex-wrap items-end justify-between gap-2 sm:mb-3">
          <h2 className="text-lg font-bold">
            {text.summary}{selectedRestaurant ? ` — ${getRestaurantName(selectedRestaurant, locale)}` : ""}
          </h2>
          <span className="text-xs text-slate-400">{text.summaryHint}</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-8">
          {eventTypes.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={eventType === item.value}
              onClick={() => {
                setEventType((current) => current === item.value ? "" : item.value);
                setPage(0);
              }}
              className={`rounded-2xl border p-3 text-start transition sm:p-4 ${
                eventType === item.value
                  ? "border-amber-300/60 bg-amber-300/10"
                  : "border-white/10 bg-slate-800/60 hover:border-white/20"
              }`}
            >
              <span className="block text-xs text-slate-300">{item[locale]}</span>
              <span className="mt-1 block text-xl font-bold tabular-nums text-white sm:mt-2 sm:text-2xl">{counts[item.value]}</span>
            </button>
          ))}
        </div>
      </section>

      {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-950/40 p-4 text-sm text-red-200">{error}</p>}

      <section className="mt-5 overflow-hidden rounded-3xl border border-white/10 bg-slate-800/70 sm:mt-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5 sm:py-4">
          <h2 className="font-bold">{text.log}</h2>
          <span aria-live="polite" className="text-sm text-slate-400">
            {loading ? text.loading : text.readCount(total)}
          </span>
        </div>
        {events.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-start text-sm">
                <thead className="bg-slate-900/70 text-xs text-slate-400">
                  <tr>
                    <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.restaurant}</th>
                    <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.interactionType}</th>
                    <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.target}</th>
                    <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.time}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {events.map((event) => {
                    const restaurant = restaurants.find((item) => item.id === event.restaurant_id);
                    return (
                      <tr key={event.id}>
                        <td className="px-3 py-3 font-medium text-white sm:px-5">{restaurant ? getRestaurantName(restaurant, locale) : text.restaurantFallback}</td>
                        <td className="px-3 py-3 text-slate-200 sm:px-5">{getEventLabel(event.event_type, locale)}</td>
                        <td className="px-3 py-3 text-slate-300 sm:px-5">{getTargetLabel(event.event_target, locale)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-300 sm:px-5" dir="ltr">{formatEventTime(event.created_at, locale)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
              <button
                type="button"
                disabled={page === 0 || loading}
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                {text.previous}
              </button>
              <span className="text-xs text-slate-400">{text.page(page + 1, pageCount)}</span>
              <button
                type="button"
                disabled={page + 1 >= pageCount || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                {text.next}
              </button>
            </div>
          </>
        ) : (
          <p className="px-5 py-12 text-center text-sm text-slate-400">
            {loading ? text.loadingEvents : text.empty}
          </p>
        )}
      </section>
    </main>
  );
}
