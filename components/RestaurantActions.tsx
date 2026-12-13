"use client";

import { useEffect, useRef, useState } from "react";
import { trackRestaurantEvent } from "@/lib/restaurant-analytics";
import type { Locale } from "@/lib/i18n";

type Props = {
  restaurantId: string;
  restaurantName: string;
  phoneNumbers: string[];
  whatsapp?: string;
  locale: Locale;
};

function getInternationalPhoneNumber(phoneNumber: string): string {
  const digits = phoneNumber.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith("0")) return `962${digits.slice(1)}`;
  return digits;
}

function getTelephoneHref(phoneNumber: string): string {
  return `tel:+${getInternationalPhoneNumber(phoneNumber)}`;
}

function getWhatsAppHref(phoneNumber: string): string {
  return `https://wa.me/${getInternationalPhoneNumber(phoneNumber)}`;
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92Z" />
    </svg>
  );
}

async function copyPageUrl(): Promise<boolean> {
  const url = window.location.href;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch (error) {
    console.warn("Clipboard API could not copy the restaurant link:", error);
  }

  const textarea = document.createElement("textarea");
  textarea.value = url;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  return copied;
}

export default function RestaurantActions({
  restaurantId,
  restaurantName,
  phoneNumbers,
  whatsapp,
  locale,
}: Props) {
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [toast, setToast] = useState("");
  const pageViewTracked = useRef(false);
  const isArabic = locale === "ar";

  useEffect(() => {
    if (pageViewTracked.current) return;
    pageViewTracked.current = true;
    void trackRestaurantEvent({ restaurantId }, "page_view");
  }, [restaurantId]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!isPhoneModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsPhoneModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPhoneModalOpen]);

  const shareRestaurant = async () => {
    void trackRestaurantEvent({ restaurantId }, "share");
    const shareData = { title: restaurantName, url: window.location.href };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.warn("Native sharing could not share the restaurant link; trying clipboard:", error);
      }
    }

    try {
      const copied = await copyPageUrl();
      setToast(copied
        ? (isArabic ? "تم نسخ الرابط" : "Link copied")
        : (isArabic ? "تعذر نسخ الرابط" : "Could not copy the link"));
    } catch (error) {
      console.error("Could not copy the restaurant link:", error);
      setToast(isArabic ? "تعذر نسخ الرابط" : "Could not copy the link");
    }
  };

  const callButton = (
    <button
      type="button"
      onClick={() => {
        void trackRestaurantEvent({ restaurantId }, "call");
        setIsPhoneModalOpen(true);
      }}
      className={actionClassName}
    >
      <span aria-hidden="true" className={shareIconClassName}><PhoneIcon /></span>
      {isArabic ? "اتصل" : "Call"}
    </button>
  );

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {phoneNumbers.length === 0 ? (
          <button
            type="button"
            disabled
            aria-label={isArabic ? "الاتصال غير متاح" : "Calling unavailable"}
            className={unavailableActionClassName}
          >
            <span aria-hidden="true" className="text-white/35"><PhoneIcon /></span>
            {isArabic ? "اتصل" : "Call"}
          </button>
        ) : phoneNumbers.length === 1 ? (
          <a
            href={getTelephoneHref(phoneNumbers[0])}
            onClick={() => void trackRestaurantEvent({ restaurantId }, "call")}
            className={actionClassName}
          >
            <span aria-hidden="true" className={shareIconClassName}><PhoneIcon /></span>
            {isArabic ? "اتصل" : "Call"}
          </a>
        ) : callButton}
        {whatsapp ? (
          <a
            href={getWhatsAppHref(whatsapp)}
            onClick={() => void trackRestaurantEvent({ restaurantId }, "whatsapp")}
            className={actionClassName}
          >
            <span aria-hidden="true" className={shareIconClassName}>
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 11.5a8.5 8.5 0 0 1-12.5 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5Z" />
                <path d="M8.5 8.3c.4-.4.8-.3 1-.1l1 1.9c.1.3.1.5-.1.7l-.7.7a7.8 7.8 0 0 0 2.8 2.7l.7-.7c.2-.2.5-.3.8-.1l1.9.9c.3.1.4.4.3.7-.2.8-.9 1.4-1.8 1.4-2.5 0-6.8-4.2-6.8-6.8 0-.6.3-1.1.9-1.4Z" />
              </svg>
            </span>
            {isArabic ? "واتساب" : "WhatsApp"}
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-label={isArabic ? "واتساب غير متاح" : "WhatsApp unavailable"}
            className={unavailableActionClassName}
          >
            <span aria-hidden="true" className="text-white/35">◉</span>
            {isArabic ? "واتساب" : "WhatsApp"}
          </button>
        )}
        <button
          type="button"
          onClick={shareRestaurant}
          className={actionClassName}
        >
          <span aria-hidden="true" className={shareIconClassName}>↗</span>
          {isArabic ? "مشاركة" : "Share"}
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[1100] -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      {isPhoneModalOpen && phoneNumbers.length > 1 && (
        <div
          className="fixed inset-0 z-[1000] grid place-items-end bg-ink/60 p-4 backdrop-blur-sm sm:place-items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsPhoneModalOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="restaurant-phone-dialog-title"
            className="w-full max-w-md rounded-3xl border border-ink/10 bg-surface p-6 shadow-2xl"
            dir={isArabic ? "rtl" : "ltr"}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 id="restaurant-phone-dialog-title" className="text-xl font-bold text-ink">
                {isArabic ? "اختر رقم الاتصال" : "Choose a phone number"}
              </h2>
              <button
                type="button"
                onClick={() => setIsPhoneModalOpen(false)}
                aria-label={isArabic ? "إغلاق" : "Close"}
                className="rounded-full px-3 py-1 text-xl text-ink/60 hover:bg-surface-raised hover:text-ink"
              >
                ×
              </button>
            </div>
            <ul className="space-y-2">
              {phoneNumbers.map((phoneNumber) => (
                <li key={phoneNumber}>
                  <a
                    href={getTelephoneHref(phoneNumber)}
                    onClick={() => {
                      setIsPhoneModalOpen(false);
                    }}
                    className="flex items-center justify-between rounded-2xl border border-ink/10 bg-surface-raised px-4 py-3 font-semibold text-ink transition hover:border-turmeric/50 hover:bg-turmeric/10"
                  >
                    <span>+{getInternationalPhoneNumber(phoneNumber)}</span>
                    <span aria-hidden="true">☎</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}

const actionClassName =
  "inline-flex min-h-14 min-w-0 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.035] px-2 py-2 text-center text-xs font-semibold leading-tight text-white/85 transition hover:border-white/20 hover:bg-white/[0.075] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-turmeric sm:flex-row sm:gap-2.5 sm:px-3 sm:text-sm";

const shareIconClassName =
  "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-sm leading-none text-white/70";

const unavailableActionClassName =
  "inline-flex min-h-14 min-w-0 cursor-not-allowed flex-col items-center justify-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2 py-2 text-center text-xs font-medium leading-tight text-white/40 sm:flex-row sm:gap-2.5 sm:px-3 sm:text-sm";
