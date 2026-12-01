import { cookies } from "next/headers";
import AdminLogin from "./add-restaurant/AdminLogin";
import AdminNavigation from "./AdminNavigation";
import { ADMIN_COOKIE_NAME, isAdminConfigured, isValidAdminSession } from "@/lib/admin-auth";

export default function AdminGate({ children }: { children: React.ReactNode }) {
  if (!isAdminConfigured()) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16" dir="rtl">
        <p role="alert" className="rounded-2xl border border-amber-400/30 bg-slate-800 p-6 text-amber-100">
          إعدادات دخول الأدمن غير مكتملة. أضف متغيرات الأدمن المطلوبة إلى إعدادات الخادم.
        </p>
      </main>
    );
  }
  if (!isValidAdminSession(cookies().get(ADMIN_COOKIE_NAME)?.value)) {
    return <AdminLogin />;
  }

  return (
    <>
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 pt-7 sm:px-6">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-amber-300">MENUJO · ADMIN</p>
          <p className="mt-1 text-sm text-slate-400">مساحة مرتبة لإدارة مطاعمك</p>
        </div>
        <AdminNavigation />
      </header>
      {children}
    </>
  );
}
