import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { Database } from "@/types/supabase";
import { getSupabaseConfig } from "@/lib/supabase/config";

const eventTypes = ["call", "whatsapp", "share", "social", "language", "rating", "location", "page_view"] as const;
type EventType = (typeof eventTypes)[number];
type EventTarget = NonNullable<Database["public"]["Tables"]["restaurant_analytics"]["Insert"]["event_target"]>;

const targetsByEventType: Partial<Record<EventType, readonly string[]>> = {
  social: ["instagram", "facebook", "tiktok"],
  language: ["ar", "en"],
  rating: ["summary", "form"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEventType(value: unknown): value is EventType {
  return typeof value === "string" && eventTypes.includes(value as EventType);
}

function isValidEventTarget(
  eventType: EventType,
  value: unknown,
): value is EventTarget | null | undefined {
  const allowedTargets = targetsByEventType[eventType];
  if (!allowedTargets) return value === undefined || value === null;
  return typeof value === "string" && allowedTargets.some((target) => target === value);
}

function isValidIdentity(value: Record<string, unknown>) {
  const hasId = value.restaurantId !== undefined;
  const hasSlug = value.restaurantSlug !== undefined;
  if (hasId === hasSlug) return false;

  if (hasId) {
    return typeof value.restaurantId === "string" &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.restaurantId);
  }

  return typeof value.restaurantSlug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.restaurantSlug) &&
    value.restaurantSlug.length <= 80;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بيانات الحدث غير صالحة." }, { status: 400 });
  }

  if (!isRecord(body) || !isValidIdentity(body) || !isEventType(body.eventType)) {
    return NextResponse.json({ error: "بيانات الحدث غير صالحة." }, { status: 400 });
  }

  const eventTarget = body.eventTarget;
  if (!isValidEventTarget(body.eventType, eventTarget)) {
    return NextResponse.json({ error: "هدف الحدث غير صالح." }, { status: 400 });
  }

  try {
    const { url, anonKey } = getSupabaseConfig();
    const supabase = createClient<Database>(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    let restaurantId = body.restaurantId as string | undefined;

    if (typeof body.restaurantSlug === "string") {
      const { data: restaurant, error } = await supabase
        .from("restaurants")
        .select("id")
        .eq("slug", body.restaurantSlug)
        .maybeSingle();

      if (error) {
        throw new Error(`Could not resolve analytics restaurant slug: ${error.message}`);
      }
      if (!restaurant) {
        return NextResponse.json({ error: "المطعم غير موجود." }, { status: 404 });
      }
      restaurantId = restaurant.id;
    }
    if (!restaurantId) {
      return NextResponse.json({ error: "معرّف المطعم غير صالح." }, { status: 400 });
    }

    const { error } = await supabase
      .from("restaurant_analytics")
      .insert({
        restaurant_id: restaurantId,
        event_type: body.eventType,
        event_target: eventTarget ?? null,
      });

    if (error) {
      throw new Error(`Could not insert restaurant analytics event: ${error.message}`);
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Could not save restaurant analytics event:", error);
    return NextResponse.json({ error: "تعذر حفظ قراءة التفاعل." }, { status: 500 });
  }
}
