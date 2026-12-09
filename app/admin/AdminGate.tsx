import { cookies } from "next/headers";
import AdminLogin from "./add-restaurant/AdminLogin";
import AdminNavigation from "./AdminNavigation";
import { getLocale } from "@/lib/i18n";
import { ADMIN_COOKIE_NAME, isAdminConfigured, isValidAdminSession } from "@/lib/admin-auth";

export default async function AdminGate({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const isArabic = locale === "ar";
  if (!isAdminConfigured()) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16" dir={isArabic ? "rtl" : "ltr"}>
        <p role="alert" className="rounded-2xl border border-amber-400/30 bg-slate-800 p-6 text-amber-100">
          {isArabic
            ? "إعدادات دخول الأدمن غير مكتملة. أضف متغيرات الأدمن المطلوبة إلى إعدادات الخادم."
            : "Admin sign-in is not configured. Add the required admin environment variables to the server settings."}
        </p>
      </main>
    );
  }
  if (!isValidAdminSession(cookies().get(ADMIN_COOKIE_NAME)?.value)) {
    return <AdminLogin />;
  }

  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:gap-4 sm:px-6 sm:pt-7">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-amber-300">MENUJO · ADMIN</p>
          <p className="mt-1 text-sm text-slate-400">
            {isArabic ? "مساحة مرتبة لإدارة مطاعمك" : "A tidy space to manage your restaurants"}
          </p>
        </div>
        <AdminNavigation locale={locale} />
      </header>
      {children}
    </>
  );
}
