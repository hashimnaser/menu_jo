"use client";

import type { AnchorHTMLAttributes } from "react";
import { trackRestaurantEvent, type RestaurantAnalyticsEventType } from "@/lib/restaurant-analytics";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  restaurantId: string;
  eventType: RestaurantAnalyticsEventType;
  eventTarget?: string;
};

export default function TrackedAnchor({
  restaurantId,
  eventType,
  eventTarget,
  ...anchorProps
}: Props) {
  return (
    <a
      {...anchorProps}
      onClick={() => void trackRestaurantEvent({ restaurantId }, eventType, eventTarget)}
    />
  );
}
