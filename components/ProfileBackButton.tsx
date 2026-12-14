"use client";

import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n";

export default function ProfileBackButton({ locale }: { locale: Locale }) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.back()}
      aria-label={locale === "ar" ? "العودة إلى الصفحة السابقة" : "Go back"}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface text-ink/70 transition hover:border-turmeric/50 hover:text-turmeric sm:h-11 sm:w-11"
    >
      <span aria-hidden="true" className="text-xl">{locale === "ar" ? "→" : "←"}</span>
    </button>
  );
}
