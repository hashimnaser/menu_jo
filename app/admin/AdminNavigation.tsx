"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "الرئيسية" },
  { href: "/admin/restaurants", label: "المطاعم" },
  { href: "/admin/add-restaurant", label: "إضافة مطعم" },
] as const;

export default function AdminNavigation() {
  const pathname = usePathname().replace(/\/+$/, "") || "/";

  return (
    <nav aria-label="روابط لوحة الإدارة" className="flex items-center gap-1 rounded-2xl border border-white/10 bg-slate-900/70 p-1.5">
      {links.map(({ href, label }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-xl px-3 py-2 text-sm font-semibold transition-colors duration-200 ${
              isActive
                ? "bg-amber-400 text-slate-950 shadow-sm"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
