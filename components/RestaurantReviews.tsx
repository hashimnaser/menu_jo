"use client";

import { useMemo, useState } from "react";
import ReviewForm from "@/components/ReviewForm";
import ReviewList from "@/components/ReviewList";
import type { Review } from "@/lib/reviews";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";

export default function RestaurantReviews({
  restaurantId,
  locale,
  initialReviews,
  reviewCount,
  ratingTotal,
}: {
  restaurantId: string;
  locale: Locale;
  initialReviews: Review[];
  reviewCount: number;
  ratingTotal: number;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [summary, setSummary] = useState({ count: reviewCount, total: ratingTotal });
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const supabase = useMemo(() => createClient(), []);
  const average = summary.count === 0 ? 0 : summary.total / summary.count;

  const loadMore = async () => {
    setLoadingMore(true);
    setLoadMoreError("");
    const { data, error } = await supabase
      .from("reviews")
      .select("id,restaurant_id,user_id,author_name,author_avatar,rating,comment,created_at,updated_at")
      .eq("restaurant_id", restaurantId)
      .order("created_at", { ascending: false })
      .range(reviews.length, reviews.length + 14);

    if (error) {
      setLoadMoreError(`${locale === "ar" ? "تعذر تحميل المزيد من التقييمات" : "Could not load more reviews"}: ${error.message}`);
    } else {
      setReviews((current) => {
        const existingIds = new Set(current.map((review) => review.id));
        return [...current, ...data.filter((review) => !existingIds.has(review.id))];
      });
    }
    setLoadingMore(false);
  };

  const handleSaved = (savedReview: Review, previousReview: Review | null) => {
    setReviews((current) =>
      [savedReview, ...current.filter((review) => review.id !== savedReview.id)]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    );
    setSummary((current) => ({
      count: current.count + (previousReview ? 0 : 1),
      total: current.total + savedReview.rating - (previousReview?.rating ?? 0),
    }));
  };

  return (
    <section id="reviews" className="mt-10 scroll-mt-6 rounded-3xl border border-ink/[0.08] bg-surface p-5 shadow-sm shadow-black/10 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.07] pb-4">
        <div>
          <span className="text-sm font-bold text-turmeric">{locale === "ar" ? "آراء الزوار" : "Guest reviews"}</span>
          <h2 className="mt-1 text-xl font-bold">{locale === "ar" ? "تقييمات المطعم" : "Restaurant reviews"}</h2>
        </div>
        <div className="text-start" aria-live="polite">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-turmeric/10 px-3 py-2 font-bold tabular-nums text-ink">
            <span aria-hidden="true" className="text-amber-500">★</span>
            {average > 0 ? average.toFixed(1) : "—"}
            <span className="font-medium text-ink/50">({summary.count})</span>
          </span>
        </div>
      </div>
      <ReviewList reviews={reviews} locale={locale} />
      {reviews.length < summary.count && (
        <div className="mt-4">
          {loadMoreError && <p role="alert" className="mb-3 text-sm text-sumac">{loadMoreError}</p>}
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="rounded-full border border-ink/10 px-4 py-2 text-sm font-semibold text-ink/70 transition hover:border-turmeric/40 hover:text-ink disabled:cursor-wait disabled:opacity-60"
          >
            {loadingMore
              ? locale === "ar" ? "جارٍ تحميل التقييمات..." : "Loading reviews..."
              : locale === "ar" ? "عرض المزيد من التقييمات" : "Load more reviews"}
          </button>
        </div>
      )}
      <ReviewForm
        restaurantId={restaurantId}
        reviews={reviews}
        onSaved={handleSaved}
        locale={locale}
      />
    </section>
  );
}
