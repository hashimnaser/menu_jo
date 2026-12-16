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
type AnalyticsReport = {
  events: AnalyticsEvent[];
  restaurants: RestaurantOption[];
  dateFrom: string;
  dateTo: string;
  restaurantId: string;
  eventType: string;
  eventTarget: string;
  createdAt: string;
};

async function loadPdfFont(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("تعذر تحميل الخط العربي لتجهيز ملف PDF.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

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
const exportPageSize = 500;

const copy = {
  ar: {
    workspace: "مساحة العمل",
    title: "قراءات التفاعل",
    description: "فلتر القراءات حسب المطعم والتفاعل والتاريخ، ثم صدّر النتائج إلى PDF.",
    restaurant: "المطعم",
    allRestaurants: "كل المطاعم",
    interactionType: "نوع التفاعل",
    allTypes: "كل التفاعلات",
    target: "التفصيل",
    allTargets: "كل التفاصيل",
    dateFrom: "من تاريخ",
    dateTo: "إلى تاريخ",
    clearFilters: "مسح الفلاتر",
    exportPdf: "تصدير PDF",
    exporting: "جارٍ تنزيل PDF...",
    reportDate: "الفترة",
    reportGenerated: "تاريخ ووقت التصدير (عمّان)",
    date: "التاريخ",
    dateAndTime: "التاريخ والوقت (عمّان)",
    dailySummary: "ملخص القراءات حسب اليوم",
    dailyTotal: "إجمالي اليوم",
    detailsTitle: "تفاصيل القراءات",
    filterAll: "الكل",
    invalidDateRange: "تاريخ البداية يجب أن يسبق تاريخ النهاية أو يساويه.",
    summary: "إجمالي القراءات",
    summaryHint: "اضغط على نوع التفاعل لتصفية السجل",
    log: "سجل التفاعلات والزيارات",
    restaurantFallback: "مطعم",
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
    description: "Filter interactions by restaurant, type, and date, then export the matching records to PDF.",
    restaurant: "Restaurant",
    allRestaurants: "All restaurants",
    interactionType: "Interaction type",
    allTypes: "All interactions",
    target: "Details",
    allTargets: "All details",
    dateFrom: "From date",
    dateTo: "To date",
    clearFilters: "Clear filters",
    exportPdf: "Export PDF",
    exporting: "Downloading PDF...",
    reportDate: "Date range",
    reportGenerated: "Export date and time (Amman)",
    date: "Date",
    dateAndTime: "Date and time (Amman)",
    dailySummary: "Daily interaction summary",
    dailyTotal: "Daily total",
    detailsTitle: "Interaction details",
    filterAll: "All",
    invalidDateRange: "The start date must be on or before the end date.",
    summary: "Total interactions",
    summaryHint: "Select a type to view its records",
    log: "Interactions and visits",
    restaurantFallback: "Restaurant",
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

function formatEventDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-GB", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function formatEventClock(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-GB", {
    timeZone: "Asia/Amman",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: locale === "ar" ? "h12" : "h23",
  }).format(new Date(value));
}

function formatEventDateTime(value: string, locale: Locale) {
  return `${formatEventDate(value, locale)} (${formatEventClock(value, locale)})`;
}

function reverseForRtlPdf(value: string) {
  return value.split("").reverse().join("");
}

function formatPdfEventDate(value: string, locale: Locale) {
  if (locale !== "ar") {
    return formatEventDate(value, locale);
  }

  return reverseForRtlPdf(getAmmanDate(value));
}

function formatPdfEventClock(value: string, locale: Locale) {
  if (locale !== "ar") {
    return formatEventClock(value, locale);
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Amman",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return reverseForRtlPdf(`${fields.hour}:${fields.minute}`);
}

function formatPdfEventDateTime(value: string, locale: Locale) {
  return `${formatPdfEventDate(value, locale)} (${formatPdfEventClock(value, locale)})`;
}

function formatPdfTimestamp(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day} | ${fields.hour}:${fields.minute}`;
}

function getAmmanDate(value: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

function formatDailySummaryDate(value: string, locale: Locale) {
  const [year, month, day] = value.split("-");
  const date = `${day}/${month}/${year}`;
  const weekday = getWeekdayLabel(value, locale);
  return `${locale === "ar" ? reverseForRtlPdf(date) : date} (${weekday})`;
}

function getWeekdayLabel(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-GB", {
    timeZone: "Asia/Amman",
    weekday: "long",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function preparePdfText(value: string, locale: Locale) {
  return locale === "ar" ? value.replace(/[()]/g, (bracket) => bracket === "(" ? ")" : "(") : value;
}

function getRestaurantName(restaurant: RestaurantOption, locale: Locale) {
  return (locale === "ar" ? restaurant.name_ar : restaurant.name_en)?.trim()
    || (locale === "ar" ? "مطعم" : "Restaurant");
}

export default function AdminAnalytics({ locale, today }: { locale: Locale; today: string }) {
  const text = copy[locale];
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [events, setEvents] = useState<AnalyticsEvent[]>([]);
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [restaurantId, setRestaurantId] = useState("");
  const [eventType, setEventType] = useState("");
  const [eventTarget, setEventTarget] = useState("");
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const dateRangeInvalid = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  useEffect(() => {
    if (dateRangeInvalid) {
      setEvents([]);
      setCounts(emptyCounts);
      setTotal(0);
      setError(text.invalidDateRange);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (restaurantId) params.set("restaurantId", restaurantId);
    if (eventType) params.set("eventType", eventType);
    if (eventTarget) params.set("eventTarget", eventTarget);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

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
  }, [restaurantId, eventType, eventTarget, dateFrom, dateTo, dateRangeInvalid, page, text.fetchError, text.invalidDateRange, text.migrationError]);

  async function exportPdf() {
    setExporting(true);
    setError("");

    try {
      const params = new URLSearchParams({ page: "0", export: "1" });
      if (restaurantId) params.set("restaurantId", restaurantId);
      if (eventType) params.set("eventType", eventType);
      if (eventTarget) params.set("eventTarget", eventTarget);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const loadPage = async (pageNumber: number) => {
        params.set("page", String(pageNumber));
        const response = await fetch(`/api/admin/analytics?${params}`, { cache: "no-store" });
        const result = await response.json() as AnalyticsResponse;
        if (!response.ok) {
          throw new Error(result.error?.includes("تحتاج إلى تحديث التحليلات")
            ? text.migrationError
            : result.error ?? text.fetchError);
        }
        return result;
      };

      const firstPage = await loadPage(0);
      const reportEvents = [...(firstPage.events ?? [])];
      const pageCount = Math.ceil((firstPage.total ?? 0) / (firstPage.pageSize ?? exportPageSize));
      for (let pageNumber = 1; pageNumber < pageCount; pageNumber += 1) {
        const nextPage = await loadPage(pageNumber);
        reportEvents.push(...(nextPage.events ?? []));
      }

      const report: AnalyticsReport = {
        events: reportEvents,
        restaurants: firstPage.restaurants ?? restaurants,
        dateFrom,
        dateTo,
        restaurantId,
        eventType,
        eventTarget,
        createdAt: new Date().toISOString(),
      };
      const [{ jsPDF }, { autoTable }, regularFont, boldFont] = await Promise.all([
        import("jspdf"),
        import("jspdf-autotable"),
        loadPdfFont("/fonts/IBMPlexSansArabic-Regular.ttf"),
        loadPdfFont("/fonts/IBMPlexSansArabic-Bold.ttf"),
      ]);
      const document = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const fontName = "IBMPlexSansArabic";
      document.addFileToVFS("IBMPlexSansArabic-Regular.ttf", regularFont);
      document.addFileToVFS("IBMPlexSansArabic-Bold.ttf", boldFont);
      document.addFont("IBMPlexSansArabic-Regular.ttf", fontName, "normal");
      document.addFont("IBMPlexSansArabic-Bold.ttf", fontName, "bold");
      document.setFont(fontName, "normal");
      document.setR2L(locale === "ar");

      const allRestaurantsLabel = text.allRestaurants;
      const restaurant = report.restaurants.find((item) => item.id === report.restaurantId);
      const reportDate = report.dateFrom && report.dateTo
        ? `${report.dateFrom} – ${report.dateTo}`
        : report.dateFrom || report.dateTo || text.filterAll;
      const filters = [
        [text.reportDate, reportDate],
        [text.restaurant, restaurant ? getRestaurantName(restaurant, locale) : allRestaurantsLabel],
        [text.interactionType, eventTypes.find((item) => item.value === report.eventType)?.[locale] ?? text.allTypes],
        [text.target, report.eventTarget ? getTargetLabel(report.eventTarget, locale) : text.allTargets],
        [text.reportGenerated, formatPdfTimestamp(report.createdAt)],
      ];
      const margin = 12;
      const textX = locale === "ar" ? document.internal.pageSize.getWidth() - margin : margin;
      const textAlign = locale === "ar" ? "right" : "left";
      const bidiTextOptions = {
        isInputVisual: false,
        isInputRtl: false,
        isSymmetricSwapping: false,
      };
      document.setFontSize(18);
      document.setFont(fontName, "bold");
      document.setR2L(false);
      const brand = "MenU | MenuJo";
      document.text(brand, locale === "ar" ? textX - document.getTextWidth(brand) : textX, 15);
      document.setR2L(locale === "ar");
      const pdfTitle = preparePdfText(text.title, locale);
      document.text(
        pdfTitle,
        locale === "ar" ? textX - document.getTextWidth(pdfTitle) : textX,
        24,
        locale === "ar" ? bidiTextOptions : undefined,
      );
      document.setFontSize(13);
      const totalLabel = `${preparePdfText(text.summary, locale)}:`;
      const totalValue = String(report.events.length);
      if (locale === "ar") {
        document.setFont(fontName, "bold");
        document.setR2L(true);
        const totalLabelWidth = document.getTextWidth(totalLabel);
        document.text(totalLabel, textX - totalLabelWidth, 34, bidiTextOptions);
        document.setR2L(false);
        const totalValueRight = textX - totalLabelWidth - 7;
        document.text(totalValue, totalValueRight - document.getTextWidth(totalValue), 34);
      } else {
        document.setFont(fontName, "bold");
        document.setR2L(false);
        document.text(`${totalLabel} ${totalValue}`, textX, 34);
      }

      document.setFont(fontName, "normal");
      document.setFontSize(9);
      filters.forEach(([label, value], index) => {
        const y = 42 + index * 6;
        if (locale === "ar") {
          document.setR2L(true);
          const labelWithColon = `${preparePdfText(label, locale)}:`;
          const labelWidth = document.getTextWidth(labelWithColon);
          document.text(labelWithColon, textX - labelWidth, y, bidiTextOptions);
          const valueX = textX - document.getTextWidth(labelWithColon) - 5;
          const pdfValue = preparePdfText(value, locale);
          const valueIsNumeric = /^[0-9\s:.,/|–—-]+$/.test(value);
          document.setR2L(!valueIsNumeric);
          document.text(pdfValue, valueX - document.getTextWidth(pdfValue), y, bidiTextOptions);
        } else {
          document.setR2L(false);
          document.text(`${label}: ${value}`, textX, y);
        }
      });
      document.setR2L(locale === "ar");

      const dailyCounts = new Map<string, Counts>();
      report.events.forEach((event) => {
        const date = getAmmanDate(event.created_at);
        const counts = dailyCounts.get(date) ?? { ...emptyCounts };
        counts[event.event_type] += 1;
        dailyCounts.set(date, counts);
      });
      const summaryHeaders = [
        text.date,
        ...eventTypes.map((item) => item[locale]),
        text.dailyTotal,
      ];
      const summaryRows = [...dailyCounts.entries()]
        .sort(([firstDate], [secondDate]) => secondDate.localeCompare(firstDate))
        .map(([date, counts]) => {
          const dailyTotal = eventTypes.reduce((sum, item) => sum + counts[item.value], 0);
          const values = [
            formatDailySummaryDate(date, locale),
            ...eventTypes.map((item) => String(counts[item.value])),
            String(dailyTotal),
          ];
          const displayedValues = locale === "ar"
            ? values.reverse().map((value) => /^[0-9/-]+$/.test(value) ? reverseForRtlPdf(value) : value)
            : values;
          return displayedValues.map((value) => preparePdfText(value, locale));
        });
      const displayedSummaryHeaders = locale === "ar" ? [...summaryHeaders].reverse() : summaryHeaders;
      const dailySummaryTitle = preparePdfText(text.dailySummary, locale);
      document.setFont(fontName, "bold");
      document.setFontSize(12);
      document.setR2L(locale === "ar");
      document.text(
        dailySummaryTitle,
        locale === "ar" ? textX - document.getTextWidth(dailySummaryTitle) : textX,
        76,
        locale === "ar" ? bidiTextOptions : undefined,
      );
      const dailySummaryStart = 81;
      let summaryFinalY = dailySummaryStart;
      autoTable(document, {
        head: [displayedSummaryHeaders.map((label) => preparePdfText(label, locale))],
        body: summaryRows,
        startY: dailySummaryStart,
        margin: { left: margin, right: margin, bottom: margin },
        theme: "grid",
        styles: {
          font: fontName,
          fontSize: 7,
          cellPadding: 1.5,
          overflow: "linebreak",
          halign: textAlign,
        },
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
        didDrawPage: ({ cursor }) => {
          summaryFinalY = cursor?.y ?? summaryFinalY;
        },
      });

      const columns = [
        { key: "restaurant", label: text.restaurant },
        { key: "eventType", label: text.interactionType },
        ...(report.events.some((event) => event.event_target) ? [{ key: "target", label: text.target }] : []),
        { key: "dateTime", label: text.dateAndTime },
      ];
      const displayedColumns = locale === "ar" ? [...columns].reverse() : columns;
      const rows = report.events.map((event) => {
        const restaurantOption = report.restaurants.find((item) => item.id === event.restaurant_id);
        const values: Record<string, string> = {
          restaurant: restaurantOption ? getRestaurantName(restaurantOption, locale) : text.restaurantFallback,
          eventType: getEventLabel(event.event_type, locale),
          target: getTargetLabel(event.event_target, locale),
          dateTime: formatPdfEventDateTime(event.created_at, locale),
        };
        return displayedColumns.map((column) => values[column.key]);
      });

      let detailsTitleY = summaryFinalY + 9;
      if (detailsTitleY + 12 > document.internal.pageSize.getHeight() - margin) {
        document.addPage();
        detailsTitleY = margin + 6;
      }
      const detailsTitle = preparePdfText(text.detailsTitle, locale);
      document.setFont(fontName, "bold");
      document.setFontSize(12);
      document.setR2L(locale === "ar");
      document.text(
        detailsTitle,
        locale === "ar" ? textX - document.getTextWidth(detailsTitle) : textX,
        detailsTitleY,
        locale === "ar" ? bidiTextOptions : undefined,
      );

      autoTable(document, {
        head: [displayedColumns.map((column) => preparePdfText(column.label, locale))],
        body: rows.map((row) => row.map((value) => preparePdfText(value ?? "", locale))),
        startY: detailsTitleY + 6,
        margin: { left: margin, right: margin, bottom: margin },
        theme: "grid",
        styles: {
          font: fontName,
          fontSize: 8,
          cellPadding: 2,
          overflow: "linebreak",
          halign: textAlign,
        },
        headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" },
      });
      document.save(`menujo-analytics-${report.dateFrom || "all"}-${report.dateTo || "all"}.pdf`);
    } catch (requestError: unknown) {
      setError(requestError instanceof Error ? requestError.message : text.fetchError);
    } finally {
      setExporting(false);
    }
  }

  const selectedRestaurant = restaurants.find((restaurant) => restaurant.id === restaurantId);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const showTargetColumn = events.some((event) => event.event_target);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 sm:pb-16 sm:pt-10" dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="mb-5 sm:mb-6">
        <p className="text-sm font-bold text-amber-300">{text.workspace}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{text.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{text.description}</p>
      </header>

      <section className="rounded-3xl border border-white/10 bg-slate-800/70 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 sm:gap-3">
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
          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200 sm:gap-2">
            {text.dateFrom}
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(0);
              }}
              className={fieldClass}
            />
          </label>
          <label className="grid min-w-0 gap-1.5 text-sm font-medium text-slate-200 sm:gap-2">
            {text.dateTo}
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(0);
              }}
              className={fieldClass}
            />
          </label>
          <div className="col-span-2 flex flex-wrap items-end gap-2 sm:col-span-3 lg:col-span-5">
            <button
              type="button"
              onClick={() => {
                setRestaurantId("");
                setEventType("");
                setEventTarget("");
                setDateFrom("");
                setDateTo("");
                setPage(0);
              }}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-200 transition hover:border-white/25"
            >
              {text.clearFilters}
            </button>
            <button
              type="button"
              onClick={() => void exportPdf()}
              disabled={loading || exporting || total === 0 || dateRangeInvalid}
              className="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {exporting ? text.exporting : text.exportPdf}
            </button>
          </div>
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
                    {showTargetColumn && <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.target}</th>}
                    <th scope="col" className="px-3 py-3 font-medium sm:px-5">{text.dateAndTime}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.07]">
                  {events.map((event) => {
                    const restaurant = restaurants.find((item) => item.id === event.restaurant_id);
                    return (
                      <tr key={event.id}>
                        <td className="px-3 py-3 font-medium text-white sm:px-5">{restaurant ? getRestaurantName(restaurant, locale) : text.restaurantFallback}</td>
                        <td className="px-3 py-3 text-slate-200 sm:px-5">{getEventLabel(event.event_type, locale)}</td>
                        {showTargetColumn && <td className="px-3 py-3 text-slate-300 sm:px-5">{getTargetLabel(event.event_target, locale)}</td>}
                        <td className="whitespace-nowrap px-3 py-3 text-slate-300 sm:px-5">{formatEventDateTime(event.created_at, locale)}</td>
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
