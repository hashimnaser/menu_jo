"use client";

import { useEffect, useState } from "react";
import { getOpeningStatus, type OpeningStatus } from "@/lib/opening-hours";
import type { Locale } from "@/lib/i18n";

export default function RestaurantOpeningStatus({
  workingHours,
  fallbackIsOpen,
  initialStatus,
  locale,
}: {
  workingHours: unknown;
  fallbackIsOpen: boolean | null;
  initialStatus: OpeningStatus;
  locale: Locale;
}) {
  const [status, setStatus] = useState(initialStatus);

  useEffect(() => {
    const updateStatus = () => setStatus(getOpeningStatus(workingHours, fallbackIsOpen));
    updateStatus();
    const interval = window.setInterval(updateStatus, 60_000);
    return () => window.clearInterval(interval);
  }, [workingHours, fallbackIsOpen]);

  const text = status.isOpen === null
    ? locale === "ar" ? "ساعات العمل غير متاحة" : "Hours unavailable"
    : status.isOpen
      ? locale === "ar" ? "مفتوح الآن" : "Open now"
      : locale === "ar" ? "مغلق الآن" : "Closed now";
  const closingTime = status.closesAt
    ? new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-US", {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(`2000-01-01T${status.closesAt}:00Z`))
    : null;
  const openingTime = status.opensAt
    ? new Intl.DateTimeFormat(locale === "ar" ? "ar-JO" : "en-US", {
      timeZone: "UTC",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(`2000-01-01T${status.opensAt}:00Z`))
    : null;

  return (
    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/60">
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          status.isOpen === null ? "bg-white/35" : status.isOpen ? "bg-emerald-300" : "bg-rose-300/70"
        }`}
      />
      <span>
        {text}
        {status.isOpen && closingTime && (
          <span className="text-white/45">
            {" · "}{locale === "ar" ? "يغلق" : "Closes"} {closingTime}
          </span>
        )}
        {status.isOpen === false && openingTime && (
          <span className="text-white/45">
            {" · "}{locale === "ar" ? "يفتح" : "Opens"} {openingTime}
          </span>
        )}
      </span>
    </p>
  );
}
