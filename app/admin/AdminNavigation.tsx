"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

const links = [
  { href: "/admin", ar: "الرئيسية", en: "Home" },
  { href: "/admin/restaurants", ar: "المطاعم", en: "Restaurants" },
  { href: "/admin/analytics", ar: "القراءات", en: "Analytics" },
  { href: "/admin/add-restaurant", ar: "إضافة مطعم", en: "Add restaurant" },
] as const;

export default function AdminNavigation({ locale }: { locale: Locale }) {
  const pathname = usePathname().replace(/\/+$/, "") || "/";

  return (
    <nav aria-label={locale === "ar" ? "روابط لوحة الإدارة" : "Admin navigation"} className="flex max-w-full items-center gap-0.5 overflow-x-auto whitespace-nowrap rounded-2xl border border-white/10 bg-slate-900/70 p-1 sm:gap-1 sm:p-1.5">
      {links.map(({ href, ar, en }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`shrink-0 rounded-xl px-2 py-2 text-xs font-semibold transition-colors duration-200 sm:px-3 sm:text-sm ${
              isActive
                ? "bg-amber-400 text-slate-950 shadow-sm"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            {locale === "ar" ? ar : en}
          </Link>
        );
      })}
    </nav>
  );
}
