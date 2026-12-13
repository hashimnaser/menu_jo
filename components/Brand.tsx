"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Navigation from "@/components/Navigation";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import type { Locale } from "@/lib/i18n";

export default function Brand({ locale = "ar", onBack }: { locale?: Locale; onBack?: () => void }) {
  const pathname = usePathname();
  const pathSegments = pathname.split("/").filter(Boolean);
  const isDirectoryPage = pathname === "/about" || pathname === "/explore";
  const isRestaurantPage =
    pathSegments.length === 1 && pathSegments[0] !== "admin" && !isDirectoryPage;
  const restaurantSlug = isRestaurantPage ? pathSegments[0] : null;

  useEffect(() => {
    if (!restaurantSlug) return;
    try {
      localStorage.setItem("menujo-last-visited-restaurant", restaurantSlug);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
  }, [restaurantSlug]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0F172A]">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:h-[4.5rem] sm:px-8">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={locale === "ar" ? "رجوع" : "Back"}
            className="grid h-10 w-10 touch-manipulation shrink-0 place-items-center rounded-full border border-white/10 bg-surface text-ink/80 transition-colors duration-100 active:scale-95 hover:border-turmeric/50 hover:text-turmeric sm:h-11 sm:w-11"
          >
            <span aria-hidden="true" className="text-xl">{locale === "ar" ? "→" : "←"}</span>
          </button>
        ) : isRestaurantPage || isDirectoryPage ? (
          <Link
            href="/"
            aria-label={locale === "ar" ? "العودة إلى الصفحة الرئيسية" : "Back to home"}
            className="grid h-10 w-10 touch-manipulation shrink-0 place-items-center rounded-full border border-white/10 bg-surface text-ink/80 transition-colors duration-100 active:scale-95 hover:border-turmeric/50 hover:text-turmeric sm:h-11 sm:w-11"
          >
            <span aria-hidden="true" className="text-xl">{locale === "ar" ? "→" : "←"}</span>
          </Link>
        ) : (
          <Navigation locale={locale} />
        )}
        <Link
          href="/"
          aria-label={locale === "ar" ? "MenU - الصفحة الرئيسية" : "MenU - Home"}
          className="absolute left-1/2 inline-flex -translate-x-1/2 items-center"
        >
          <span dir="ltr" className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            Men<span className="text-turmeric">U</span>
          </span>
        </Link>
        {(isRestaurantPage || isDirectoryPage) && (
          <LanguageSwitcher
            locale={locale}
            variant="header"
            restaurantSlug={restaurantSlug ?? undefined}
          />
        )}
      </div>
    </header>
  );
}
