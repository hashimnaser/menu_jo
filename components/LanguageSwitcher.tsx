"use client";

import { useState } from "react";
import { trackRestaurantEvent } from "@/lib/restaurant-analytics";
import type { Locale } from "@/lib/i18n";

export default function LanguageSwitcher({
  locale,
  variant = "light",
  restaurantSlug,
}: {
  locale: Locale;
  variant?: "light" | "brand" | "header";
  restaurantSlug?: string;
}) {
  const [changing, setChanging] = useState(false);

  async function changeLanguage() {
    if (changing) return;
    setChanging(true);
    const nextLocale = locale === "ar" ? "en" : "ar";
    if (restaurantSlug) {
      await trackRestaurantEvent({ restaurantSlug }, "language", nextLocale);
    }
    document.cookie = `menu-locale=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <button
      type="button"
      onClick={changeLanguage}
      disabled={changing}
      lang={locale === "ar" ? "en" : "ar"}
      aria-label={locale === "ar" ? "Switch language to English" : "غيّر اللغة إلى العربية"}
      className={`touch-manipulation text-sm transition-colors duration-100 active:scale-95 disabled:opacity-60 ${
        variant === "header"
          ? "inline-flex min-h-9 items-center rounded-lg border border-white/10 bg-white/[0.035] px-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.075] hover:text-white"
          : variant === "brand"
          ? "flex w-full items-center gap-3 rounded-xl px-3 py-3 font-medium text-slate-200 transition-colors duration-100 hover:bg-surface-raised hover:text-ink"
          : "rounded-full border border-slate-200 bg-slate-100 px-3 py-2 font-bold text-slate-700 hover:border-amber-400 hover:text-amber-600"
      }`}
    >
      {variant === "header" && (
        <span dir="ltr" className="inline-flex items-center gap-1.5">
          <span className="text-slate-400">{locale === "ar" ? "عربي" : "EN"}</span>
          <span aria-hidden="true" className="text-white/25">/</span>
          <span className="font-semibold text-white">{locale === "ar" ? "EN" : "عربي"}</span>
        </span>
      )}
      {variant === "brand" && (
        <span className="grid h-8 w-8 shrink-0 place-items-center text-slate-400">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" strokeLinecap="round" />
          </svg>
        </span>
      )}
      {variant === "brand" && <span className="flex-1 text-start">{locale === "ar" ? "اللغة" : "Language"}</span>}
      {variant !== "header" && (
        <span className={variant === "brand" ? "text-sm text-slate-400" : undefined}>
          {locale === "ar" ? "English" : "العربية"}
        </span>
      )}
    </button>
  );
}
