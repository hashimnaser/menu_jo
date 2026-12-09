import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, isAdminConfigured, isValidAdminSession } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const eventTypes = ["call", "whatsapp", "share", "social", "language", "rating", "location", "page_view"] as const;
type EventType = (typeof eventTypes)[number];
const eventTargets = ["instagram", "facebook", "tiktok", "ar", "en", "summary", "form"] as const;
const pageSize = 50;

function isEventType(value: string): value is EventType {
  return eventTypes.includes(value as EventType);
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
  const pageValue = searchParams.get("page") ?? "0";
  const page = Number(pageValue);

  if (
    (restaurantId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(restaurantId)) ||
    (eventType && !isEventType(eventType)) ||
    (eventTarget && !eventTargets.includes(eventTarget as (typeof eventTargets)[number])) ||
    !/^\d+$/.test(pageValue) ||
    !Number.isSafeInteger(page) ||
    page > 100_000
  ) {
    return NextResponse.json({ error: "قيم الفلترة غير صالحة." }, { status: 400 });
  }

  const selectedEventType = isEventType(eventType) ? eventType : undefined;
  const selectedEventTarget = eventTargets.find((target) => target === eventTarget);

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
          .range(page * pageSize, page * pageSize + pageSize - 1);
        if (restaurantId) query = query.eq("restaurant_id", restaurantId);
        if (selectedEventType) query = query.eq("event_type", selectedEventType);
        if (selectedEventTarget) query = query.eq("event_target", selectedEventTarget);
        return query;
      })(),
      Promise.all(eventTypes.map(async (type) => {
        let query = supabase
          .from("restaurant_analytics")
          .select("id", { count: "exact", head: true })
          .eq("event_type", type);
        if (restaurantId) query = query.eq("restaurant_id", restaurantId);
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
          pageSize,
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
      pageSize,
    });
  } catch (error) {
    console.error("Could not load admin restaurant analytics:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "تعذر تحميل قراءات المطاعم." },
      { status: 500 },
    );
  }
}
