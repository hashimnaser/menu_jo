"use client";

export type RestaurantAnalyticsEventType =
  | "call"
  | "whatsapp"
  | "share"
  | "social"
  | "language"
  | "rating"
  | "location"
  | "page_view";

type RestaurantIdentity = { restaurantId: string } | { restaurantSlug: string };

export async function trackRestaurantEvent(
  restaurant: RestaurantIdentity,
  eventType: RestaurantAnalyticsEventType,
  eventTarget?: string,
): Promise<void> {
  try {
    const response = await fetch("/api/restaurant-analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...restaurant, eventType, eventTarget }),
      keepalive: true,
    });

    if (!response.ok) {
      console.error(`Could not record restaurant ${eventType} event: ${response.status}`);
    }
  } catch (error) {
    console.error(`Could not record restaurant ${eventType} event:`, error);
  }
}
