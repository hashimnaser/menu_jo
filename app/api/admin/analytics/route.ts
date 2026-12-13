import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, isAdminConfigured, isValidAdminSession } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const eventTypes = ["call", "whatsapp", "share", "social", "language", "rating", "location", "page_view"] as const;
type EventType = (typeof eventTypes)[number];
const eventTargets = ["instagram", "facebook", "tiktok", "ar", "en", "summary", "form"] as const;
const pageSize = 50;
const exportPageSize = 500;

function isEventType(value: string): value is EventType {
  return eventTypes.includes(value as EventType);
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getAmmanDayStart(value: string) {
  const localMidnightAsUtc = new Date(`${value}T00:00:00.000Z`);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  let timestamp = localMidnightAsUtc.getTime();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const parts = Object.fromEntries(
      formatter.formatToParts(new Date(timestamp)).map((part) => [part.type, part.value]),
    );
    const formattedAsUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    timestamp = localMidnightAsUtc.getTime() - (formattedAsUtc - timestamp);
  }

  return new Date(timestamp).toISOString();
}

export async function GET(request: NextRequest) {
  if (!isAdminConfigured()) {
    return NextResponse.json({ error: "إعدادات دخول الأدمن غير مكتملة على الخادم." }, { status: 503 });
  }
  if (!isValidAdminSession(cookies().get(ADMIN_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "يلزم تسجيل دخول الأدمن." }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const restaurantId = searchParams.get("restaurantId") ?? "";
  const eventType = searchParams.get("eventType") ?? "";
  const eventTarget = searchParams.get("eventTarget") ?? "";
  const dateFrom = searchParams.get("dateFrom") ?? "";
  const dateTo = searchParams.get("dateTo") ?? "";
  const exporting = searchParams.get("export") === "1";
  const pageValue = searchParams.get("page") ?? "0";
  const page = Number(pageValue);

  if (
    (restaurantId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(restaurantId)) ||
    (eventType && !isEventType(eventType)) ||
    (eventTarget && !eventTargets.includes(eventTarget as (typeof eventTargets)[number])) ||
    (dateFrom && !isValidDate(dateFrom)) ||
    (dateTo && !isValidDate(dateTo)) ||
    (dateFrom && dateTo && dateFrom > dateTo) ||
    !/^\d+$/.test(pageValue) ||
    !Number.isSafeInteger(page) ||
    page > 100_000
  ) {
    return NextResponse.json({ error: "قيم الفلترة غير صالحة." }, { status: 400 });
  }

  const selectedEventType = isEventType(eventType) ? eventType : undefined;
  const selectedEventTarget = eventTargets.find((target) => target === eventTarget);
  const selectedPageSize = exporting ? exportPageSize : pageSize;
  const dateFromBound = dateFrom ? getAmmanDayStart(dateFrom) : undefined;
  const dateToNextDay = dateTo
    ? new Date(new Date(`${dateTo}T00:00:00Z`).getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    : undefined;
  const dateToBound = dateToNextDay ? getAmmanDayStart(dateToNextDay) : undefined;

  try {
    const supabase = createAdminClient();
    const [restaurantsResult, eventsResult, countEntries] = await Promise.all([
      supabase.from("restaurants").select("id,name,name_ar,name_en,slug").order("name"),
      (async () => {
        let query = supabase
          .from("restaurant_analytics")
          .select("id,restaurant_id,event_type,event_target,created_at", { count: "exact" })
          .in("event_type", eventTypes)
          .order("created_at", { ascending: false })
          .range(page * selectedPageSize, page * selectedPageSize + selectedPageSize - 1);
        if (restaurantId) query = query.eq("restaurant_id", restaurantId);
        if (selectedEventType) query = query.eq("event_type", selectedEventType);
        if (selectedEventTarget) query = query.eq("event_target", selectedEventTarget);
        if (dateFromBound) query = query.gte("created_at", dateFromBound);
        if (dateToBound) query = query.lt("created_at", dateToBound);
        return query;
      })(),
      exporting
        ? Promise.resolve([] as Array<readonly [EventType, number]>)
        : Promise.all(eventTypes.map(async (type) => {
          let query = supabase
            .from("restaurant_analytics")
            .select("id", { count: "exact", head: true })
            .eq("event_type", type);
          if (restaurantId) query = query.eq("restaurant_id", restaurantId);
          if (selectedEventTarget) query = query.eq("event_target", selectedEventTarget);
          if (dateFromBound) query = query.gte("created_at", dateFromBound);
          if (dateToBound) query = query.lt("created_at", dateToBound);
          const { count, error } = await query;
          if (error) throw new Error(`Could not count ${type} analytics: ${error.message}`);
          return [type, count ?? 0] as const;
        })),
    ]);

    if (restaurantsResult.error) {
      throw new Error(`Could not load analytics restaurant filters: ${restaurantsResult.error.message}`);
    }
    if (eventsResult.error) {
      if (eventsResult.error.code === "42703" && /event_target/.test(eventsResult.error.message)) {
        return NextResponse.json({
          restaurants: restaurantsResult.data ?? [],
          events: [],
          counts: Object.fromEntries(countEntries),
          total: 0,
          page,
          pageSize: selectedPageSize,
          error: "قاعدة البيانات تحتاج إلى تحديث التحليلات. شغّل supabase/restaurant_analytics_click_tracking.sql ثم أعد تحميل الصفحة.",
        }, { status: 503 });
      }
      throw new Error(`Could not load restaurant analytics: ${eventsResult.error.message}`);
    }

    return NextResponse.json({
      restaurants: restaurantsResult.data ?? [],
      events: eventsResult.data ?? [],
      counts: Object.fromEntries(countEntries),
      total: eventsResult.count ?? 0,
      page,
      pageSize: selectedPageSize,
    });
  } catch (error) {
    console.error("Could not load admin restaurant analytics:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "تعذر تحميل قراءات المطاعم." },
      { status: 500 },
    );
  }
}
