"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import Image from "next/image";
import type { Restaurant } from "@/lib/data";
import { calculateDistance } from "@/lib/distance";
import { isSupabaseStorageImage } from "@/lib/images";
import { norm } from "@/lib/search";
import { restaurantCategories, type RestaurantCategoryId } from "@/lib/restaurant-categories";
import type { Locale } from "@/lib/i18n";
import { formatPriceRange, getPriceRange } from "@/lib/price-range";
import { getOpeningStatus, hasWorkingHours } from "@/lib/opening-hours";
import RestaurantOpeningStatus from "@/components/RestaurantOpeningStatus";

const RestaurantMap = dynamic(() => import("@/components/RestaurantMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[380px] animate-pulse rounded-3xl bg-surface sm:h-[460px]" />
  ),
});

type SortOrder = "default" | "nearest" | "rating" | "newest" | "alphabetical";
type PriceTier = "all" | "economy" | "mid" | "high";
type RestaurantLocation = { city: string; area: string };

const serviceOptions = [
  { value: "delivery", ar: "توصيل", en: "Delivery" },
  { value: "takeaway", ar: "استلام", en: "Takeaway" },
  { value: "dine_in", ar: "محلي", en: "Dine-in" },
] as const;

function getRestaurantLocations(restaurant: Restaurant, locale: Locale): RestaurantLocation[] {
  const branchLocations = (restaurant.branches ?? [])
    .map((branch) => ({
      city: (locale === "ar" ? branch.city : branch.cityEn)?.trim() ?? "",
      area: (locale === "ar" ? branch.area : branch.areaEn)?.trim() ?? "",
    }))
    .filter((location) => location.city || location.area);
  if (branchLocations.length) return branchLocations;

  const city = (locale === "ar" ? restaurant.city : restaurant.cityEn ?? restaurant.city)?.trim() ?? "";
  const area = (locale === "ar" ? restaurant.area : restaurant.areaEn)?.trim() ?? "";
  return city || area ? [{ city, area }] : [];
}

function getRestaurantCategoryLabels(restaurant: Restaurant): string[] {
  return [...(restaurant.restaurantCategories ?? []), ...(restaurant.cuisine ?? [])]
    .filter((value): value is string => typeof value === "string" && Boolean(value.trim()));
}

function getMenuCategories(restaurant: Restaurant) {
  return (restaurant.categories ?? []).map((category) => ({
    ...category,
    items: Array.isArray(category.items) ? category.items : [],
  }));
}

function getPriceTier(restaurant: Restaurant): Exclude<PriceTier, "all"> | null {
  const range = restaurant.menuPriceRange
    ?? getPriceRange(getMenuCategories(restaurant), restaurant.priceRangeMin, restaurant.priceRangeMax);
  if (!range) return null;
  const midpoint = (range.minimum + range.maximum) / 2;
  if (midpoint <= 5) return "economy";
  if (midpoint <= 10) return "mid";
  return "high";
}

export default function Explore({
  restaurants,
  coordinatesAvailable,
  locale,
  fullPage = false,
}: {
  restaurants: Restaurant[];
  coordinatesAvailable: boolean;
  locale: Locale;
  fullPage?: boolean;
}) {
  const pathname = usePathname();
  const showMap = !fullPage && pathname === "/";
  const [q, setQ] = useState("");
  const [browseCategory, setBrowseCategory] = useState<RestaurantCategoryId | null>(null);
  const [advancedFiltersOpen, setAdvancedFiltersOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [openNowOnly, setOpenNowOnly] = useState(false);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [priceTier, setPriceTier] = useState<PriceTier>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const browseDragStart = useRef<{ x: number; scrollLeft: number; pointerId: number; moved: boolean } | null>(null);
  const suppressBrowseClick = useRef(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "error">("idle");
  const [locationMessage, setLocationMessage] = useState("");
  const [locationRequested, setLocationRequested] = useState(false);
  const [lastVisitedSlug, setLastVisitedSlug] = useState<string | null>(null);
  const [menuRestaurantSlugs, setMenuRestaurantSlugs] = useState<string[]>([]);
  const [menuSearchError, setMenuSearchError] = useState("");
  const [menuSearchLoading, setMenuSearchLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    if (!fullPage) return;
    const interval = window.setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, [fullPage]);

  useEffect(() => {
    try {
      setLastVisitedSlug(localStorage.getItem("menujo-last-visited-restaurant"));
    } catch {
      setLastVisitedSlug(null);
    }
  }, []);

  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setMenuRestaurantSlugs([]);
      setMenuSearchError("");
      setMenuSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    setMenuSearchLoading(true);
    const timeout = window.setTimeout(() => {
      setMenuRestaurantSlugs([]);
      setMenuSearchError("");
      void fetch(`/api/menu-search?q=${encodeURIComponent(query)}`, { signal: controller.signal, cache: "no-store" })
        .then(async (response) => {
          const result = await response.json() as { slugs?: string[]; error?: string };
          if (!response.ok) throw new Error(result.error ?? "Could not search restaurant menus.");
          setMenuRestaurantSlugs(result.slugs ?? []);
          setMenuSearchLoading(false);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setMenuSearchError(error instanceof Error ? error.message : "Could not search restaurant menus.");
          setMenuSearchLoading(false);
        });
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [q]);

  useEffect(() => {
    setVisibleCount(12);
  }, [q, browseCategory, selectedCategories, selectedCity, selectedArea, openNowOnly, selectedServices, priceTier, sortOrder, userLocation]);

  const searchableRestaurants = useMemo(
    () => restaurants.map((restaurant) => {
      const categories = restaurant.categories ?? [];
      const searchValues = [
          restaurant.name,
          restaurant.nameEn,
          restaurant.tagline,
          restaurant.taglineEn,
          restaurant.city,
          ...getRestaurantCategoryLabels(restaurant),
          ...(restaurant.cuisineEn ?? []),
          ...categories.flatMap((category) => [category.title, category.titleEn]),
        ].filter((value): value is string => typeof value === "string");
      return { restaurant, searchText: norm(searchValues.join(" ")) };
    }),
    [restaurants],
  );

  const categoryOptions = useMemo(() => {
    const options = new Map<string, string>();
    for (const restaurant of restaurants) {
      for (const label of getRestaurantCategoryLabels(restaurant)) {
        const key = norm(label);
        if (key && !options.has(key)) options.set(key, label);
      }
    }
    return [...options.entries()].map(([key, label]) => ({ key, label }));
  }, [restaurants]);

  const locationOptions = useMemo(() => {
    const options = new Map<string, RestaurantLocation>();
    for (const restaurant of restaurants) {
      for (const location of getRestaurantLocations(restaurant, locale)) {
        const key = norm(location.city);
        if (key && !options.has(key)) options.set(key, location);
      }
    }
    return [...options.entries()].map(([key, location]) => ({ key, ...location }));
  }, [restaurants, locale]);

  const availableAreas = useMemo(() => {
    const areas = new Map<string, string>();
    for (const restaurant of restaurants) {
      for (const location of getRestaurantLocations(restaurant, locale)) {
        if (norm(location.city) !== selectedCity || !location.area) continue;
        const key = norm(location.area);
        if (key && !areas.has(key)) areas.set(key, location.area);
      }
    }
    return [...areas.entries()].map(([key, label]) => ({ key, label }));
  }, [restaurants, locale, selectedCity]);

  const list = useMemo(() => {
    const n = norm(q);
    const filtered = searchableRestaurants.filter(({ restaurant, searchText }) =>
      (!browseCategory || restaurant.restaurantCategoryIds?.includes(browseCategory)) &&
      (!n || searchText.includes(n) || menuRestaurantSlugs.includes(restaurant.slug)) &&
      (!selectedCategories.length || getRestaurantCategoryLabels(restaurant).some((label) => selectedCategories.includes(norm(label)))) &&
      (!selectedCity || getRestaurantLocations(restaurant, locale).some((location) => norm(location.city) === selectedCity)) &&
      (!selectedArea || getRestaurantLocations(restaurant, locale).some((location) => norm(location.city) === selectedCity && norm(location.area) === selectedArea)) &&
      (!openNowOnly || getOpeningStatus(restaurant.workingHours, restaurant.isOpenNow, currentTime).isOpen === true) &&
      (!selectedServices.length || (restaurant.serviceTypes ?? []).some((service) => selectedServices.includes(service))) &&
      (priceTier === "all" || getPriceTier(restaurant) === priceTier),
    );

    const withDistances = filtered.map(({ restaurant }) => ({
      restaurant,
      distance: userLocation ? getDistance(userLocation, restaurant) : null,
    }));

    const effectiveSort = fullPage ? sortOrder : userLocation ? "nearest" : "default";
    if (effectiveSort === "nearest" && userLocation) {
      withDistances.sort((a, b) => {
        if (a.distance === null) return b.distance === null ? 0 : 1;
        if (b.distance === null) return -1;
        return a.distance - b.distance;
      });
    } else if (effectiveSort === "rating") {
      withDistances.sort((a, b) => {
        const ratingA = (a.restaurant.reviewCount ?? 0) > 0 ? a.restaurant.averageRating ?? -1 : -1;
        const ratingB = (b.restaurant.reviewCount ?? 0) > 0 ? b.restaurant.averageRating ?? -1 : -1;
        return ratingB - ratingA;
      });
    } else if (effectiveSort === "newest") {
      withDistances.sort((a, b) => {
        const dateA = Date.parse(a.restaurant.createdAt ?? "");
        const dateB = Date.parse(b.restaurant.createdAt ?? "");
        return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0);
      });
    } else if (effectiveSort === "alphabetical") {
      withDistances.sort((a, b) => a.restaurant.name.localeCompare(b.restaurant.name, locale));
    }

    if (effectiveSort === "default" || (!fullPage && effectiveSort === "nearest")) {
      const lastVisitedIndex = withDistances.findIndex(({ restaurant }) => restaurant.slug === lastVisitedSlug);
      if (lastVisitedIndex > 0) {
        const [lastVisited] = withDistances.splice(lastVisitedIndex, 1);
        withDistances.unshift(lastVisited);
      }
    }

    return withDistances;
  }, [
    q,
    browseCategory,
    searchableRestaurants,
    userLocation,
    lastVisitedSlug,
    selectedCategories,
    selectedCity,
    selectedArea,
    openNowOnly,
    selectedServices,
    priceTier,
    sortOrder,
    currentTime,
    locale,
    fullPage,
    menuRestaurantSlugs,
  ]);
  const visibleRestaurants = list.slice(0, visibleCount);
  const nearestRestaurantSlug = userLocation
    ? list.find(({ distance }) => distance !== null)?.restaurant.slug
    : undefined;
  const mapRestaurants = useMemo(
    () => list.map(({ restaurant }) => restaurant),
    [list],
  );

  const requestLocation = useCallback(() => {
    setLocationRequested(true);
    if (!navigator.geolocation) {
      setUserLocation(null);
      setLocationStatus("error");
      setLocationMessage(locale === "ar" ? "متصفحك لا يدعم تحديد الموقع. يمكنك تصفّح المطاعم بالترتيب المعتاد." : "Your browser does not support location access. You can still browse restaurants.");
      return;
    }

    setLocationStatus("loading");
    setLocationMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setUserLocation({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationStatus("idle");
      },
      (error) => {
        setUserLocation(null);
        setLocationStatus("error");
        setLocationMessage(
          locale === "ar"
            ? error.code === error.PERMISSION_DENIED
              ? "لا مشكلة! سنعرض المطاعم بالترتيب المعتاد. يمكنك السماح بتحديد الموقع متى رغبت."
              : error.code === error.TIMEOUT
                ? "تأخر تحديد موقعك. سنعرض المطاعم بالترتيب المعتاد، ويمكنك المحاولة مرة ثانية."
                : "تعذر تحديد موقعك حالياً. سنعرض المطاعم بالترتيب المعتاد، ويمكنك المحاولة مرة ثانية."
            : error.code === error.PERMISSION_DENIED
              ? "No problem. Restaurants will stay in their usual order. You can allow location access anytime."
              : error.code === error.TIMEOUT
                ? "Location lookup timed out. Restaurants will stay in their usual order; please try again."
                : "Could not determine your location. Restaurants will stay in their usual order; please try again.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    );
  }, [locale]);

  const resetFilters = () => {
    setQ("");
    setBrowseCategory(null);
    setSelectedCategories([]);
    setSelectedCity("");
    setSelectedArea("");
    setOpenNowOnly(false);
    setSelectedServices([]);
    setPriceTier("all");
    setSortOrder("default");
    setUserLocation(null);
    setLocationStatus("idle");
    setLocationMessage("");
    setLocationRequested(false);
  };

  return (
    <section>
      <label className="search-box flex items-center gap-3 rounded-2xl border border-ink/10 bg-surface p-2.5 shadow-lg shadow-black/20 transition focus-within:border-turmeric/50 focus-within:shadow-xl focus-within:shadow-black/30">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface-raised text-ink/60">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 4.2 4.2" strokeLinecap="round" />
          </svg>
        </span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          type="search"
          placeholder={fullPage
            ? locale === "ar" ? "ابحث عن مطعم أو صنف مثل شاورما أو برجر" : "Search restaurants or dishes"
            : locale === "ar" ? "ابحث عن مطعم" : "Search for a restaurant"}
          aria-label={locale === "ar" ? "ابحث عن مطعم أو وجبة" : "Search restaurants or dishes"}
          className="min-w-0 flex-1 bg-transparent py-3 text-base text-ink outline-none placeholder:text-ink/40 sm:text-lg"
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="rounded-xl px-3 py-2 text-sm font-medium text-ink/55 hover:bg-surface-raised" aria-label={locale === "ar" ? "مسح البحث" : "Clear search"}>
            {locale === "ar" ? "مسح" : "Clear"}
          </button>
        )}
      </label>

      {menuSearchError && (
        <p role="alert" className="mt-2 text-sm text-sumac">
          {locale === "ar" ? "تعذر البحث في أصناف المنيو" : "Could not search menu items"}: {menuSearchError}
        </p>
      )}

      {fullPage && (
        <div className="mt-3 rounded-2xl border border-ink/10 bg-surface p-3 shadow-lg shadow-black/10 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label={locale === "ar" ? "تصفية سريعة حسب فئة الطعام" : "Quick filter by food category"}
              className="browse-category-scroll flex min-w-0 flex-1 touch-pan-x gap-2 overflow-x-auto overscroll-x-contain py-1"
            >
              {[null, ...restaurantCategories.map((category) => category.id)].map((categoryId) => (
                <button
                  key={categoryId ?? "all"}
                  type="button"
                  onClick={() => setBrowseCategory(categoryId)}
                  aria-pressed={browseCategory === categoryId}
                  className={`shrink-0 touch-manipulation rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    browseCategory === categoryId
                      ? "bg-turmeric text-paper"
                      : "bg-surface-raised text-ink/70 hover:text-ink"
                  }`}
                >
                  {categoryId === null
                    ? locale === "ar" ? "الكل" : "All"
                    : restaurantCategories.find((category) => category.id === categoryId)?.[locale === "ar" ? "ar" : "en"]}
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-pressed={openNowOnly}
              onClick={() => setOpenNowOnly((current) => !current)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition ${
                openNowOnly ? "bg-emerald-500/15 text-emerald-300" : "bg-surface-raised text-ink/70 hover:text-ink"
              }`}
            >
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${openNowOnly ? "bg-emerald-400" : "bg-ink/30"}`} />
              {locale === "ar" ? "مفتوح الآن" : "Open now"}
            </button>
          </div>

          <div className="mt-2 border-t border-ink/10 pt-2">
            <button
              type="button"
              aria-expanded={advancedFiltersOpen}
              aria-controls="explore-advanced-filters"
              onClick={() => setAdvancedFiltersOpen((current) => !current)}
              className="inline-flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-ink/75 transition hover:bg-surface-raised hover:text-ink"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-none stroke-current" strokeWidth="1.7">
                <path d="M3 5h14M5.5 10h9M8 15h4" strokeLinecap="round" />
              </svg>
              {locale === "ar" ? "فلاتر متقدمة" : "Advanced filters"}
              <span aria-hidden="true" className={`text-xs transition-transform ${advancedFiltersOpen ? "rotate-180" : ""}`}>⌄</span>
            </button>
          </div>

          {advancedFiltersOpen && (
            <div id="explore-advanced-filters" className="mt-3 border-t border-ink/10 pt-3">
              <fieldset>
                <legend className="mb-2 text-xs font-semibold text-ink/65">
                  {locale === "ar" ? "التصنيف / نوع المطبخ (يمكن اختيار أكثر من واحد)" : "Category / cuisine (select multiple)"}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {categoryOptions.length ? categoryOptions.map(({ key, label }) => {
                    const selected = selectedCategories.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedCategories((current) =>
                          selected ? current.filter((value) => value !== key) : [...current, key],
                        )}
                        className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? "bg-turmeric text-[#241300]"
                            : "bg-surface-raised text-ink/70 hover:text-ink"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  }) : (
                    <span className="text-xs text-ink/50">{locale === "ar" ? "لا توجد تصنيفات متاحة" : "No categories available"}</span>
                  )}
                </div>
              </fieldset>

              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                <label className="block text-xs font-semibold text-ink/70">
                  {locale === "ar" ? "المدينة" : "City"}
                  <select
                    value={selectedCity}
                    onChange={(event) => {
                      setSelectedCity(event.target.value);
                      setSelectedArea("");
                    }}
                    className="mt-1 w-full rounded-lg border border-ink/10 bg-surface-raised px-2.5 py-2 text-sm font-normal text-ink outline-none focus:border-turmeric/60"
                  >
                    <option value="">{locale === "ar" ? "كل المدن" : "All cities"}</option>
                    {[...locationOptions]
                      .sort((a, b) => a.city.localeCompare(b.city, locale))
                      .map(({ key, city }) => <option key={key} value={key}>{city}</option>)}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-ink/70">
                  {locale === "ar" ? "المنطقة" : "Area"}
                  <select
                    value={selectedArea}
                    onChange={(event) => setSelectedArea(event.target.value)}
                    disabled={!selectedCity || !availableAreas.length}
                    className="mt-1 w-full rounded-lg border border-ink/10 bg-surface-raised px-2.5 py-2 text-sm font-normal text-ink outline-none focus:border-turmeric/60 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="">{locale === "ar" ? "كل المناطق" : "All areas"}</option>
                    {[...availableAreas]
                      .sort((a, b) => a.label.localeCompare(b.label, locale))
                      .map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-ink/70">
                  {locale === "ar" ? "نطاق السعر (د.أ)" : "Price range (JOD)"}
                  <select
                    value={priceTier}
                    onChange={(event) => setPriceTier(event.target.value as PriceTier)}
                    className="mt-1 w-full rounded-lg border border-ink/10 bg-surface-raised px-2.5 py-2 text-sm font-normal text-ink outline-none focus:border-turmeric/60"
                  >
                    <option value="all">{locale === "ar" ? "الكل" : "Any price"}</option>
                    <option value="economy">{locale === "ar" ? "اقتصادي (حتى 5 د.أ)" : "Budget (up to JOD 5)"}</option>
                    <option value="mid">{locale === "ar" ? "متوسط (5–10 د.أ)" : "Mid-range (JOD 5–10)"}</option>
                    <option value="high">{locale === "ar" ? "مرتفع (أكثر من 10 د.أ)" : "Higher (over JOD 10)"}</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold text-ink/70">
                  {locale === "ar" ? "ترتيب النتائج" : "Sort results"}
                  <select
                    value={sortOrder}
                    onChange={(event) => {
                      const nextOrder = event.target.value as SortOrder;
                      setSortOrder(nextOrder);
                      if (nextOrder === "nearest" && !userLocation) requestLocation();
                    }}
                    className="mt-1 w-full rounded-lg border border-ink/10 bg-surface-raised px-2.5 py-2 text-sm font-normal text-ink outline-none focus:border-turmeric/60"
                  >
                    <option value="default">{locale === "ar" ? "الافتراضي" : "Default"}</option>
                    <option value="nearest">{locale === "ar" ? "الأقرب إليّ" : "Nearest to me"}</option>
                    <option value="rating">{locale === "ar" ? "الأعلى تقييماً" : "Highest rated"}</option>
                    <option value="newest">{locale === "ar" ? "الأحدث إضافة" : "Newest"}</option>
                    <option value="alphabetical">{locale === "ar" ? "أبجدياً" : "Alphabetical"}</option>
                  </select>
                </label>

                <fieldset className="col-span-2 flex flex-wrap items-center gap-1.5 sm:col-span-1">
                  <legend className="mb-1 w-full text-xs font-semibold text-ink/70">
                    {locale === "ar" ? "نوع الخدمة" : "Service"}
                  </legend>
                  {serviceOptions.map((service) => {
                    const selected = selectedServices.includes(service.value);
                    return (
                      <button
                        key={service.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedServices((current) =>
                          selected
                            ? current.filter((value) => value !== service.value)
                            : [...current, service.value],
                        )}
                        className={`rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
                          selected ? "bg-turmeric text-[#241300]" : "bg-surface-raised text-ink/70 hover:text-ink"
                        }`}
                      >
                        {service[locale === "ar" ? "ar" : "en"]}
                      </button>
                    );
                  })}
                </fieldset>
              </div>
            </div>
          )}
        </div>
      )}

      {!fullPage && <div className="mt-5 flex min-w-0 items-center gap-3">
        <p className="shrink-0 text-sm font-medium text-ink/55">{locale === "ar" ? "تصفّح حسب:" : "Browse by:"}</p>
        <div
          role="group"
          aria-label={locale === "ar" ? "تصفية حسب فئة الطعام" : "Filter by food category"}
          tabIndex={0}
          className="browse-category-scroll min-w-0 flex-1 touch-pan-x flex gap-2 overflow-x-auto overscroll-x-contain py-1"
          onPointerDown={(event) => {
            if (event.pointerType === "touch" || event.button !== 0) return;
            browseDragStart.current = {
              x: event.clientX,
              scrollLeft: event.currentTarget.scrollLeft,
              pointerId: event.pointerId,
              moved: false,
            };
          }}
          onPointerMove={(event) => {
            const drag = browseDragStart.current;
            if (!drag) return;
            const delta = event.clientX - drag.x;
            if (!drag.moved && Math.abs(delta) > 4) {
              drag.moved = true;
              event.currentTarget.setPointerCapture(drag.pointerId);
            }
            if (drag.moved) event.currentTarget.scrollLeft = drag.scrollLeft - delta;
          }}
          onPointerUp={() => {
            suppressBrowseClick.current = browseDragStart.current?.moved ?? false;
            browseDragStart.current = null;
            if (suppressBrowseClick.current) {
              window.setTimeout(() => {
                suppressBrowseClick.current = false;
              }, 0);
            }
          }}
          onPointerCancel={() => {
            browseDragStart.current = null;
          }}
          onClickCapture={(event) => {
            if (!suppressBrowseClick.current) return;
            event.preventDefault();
            event.stopPropagation();
            suppressBrowseClick.current = false;
          }}
        >
          {[null, ...restaurantCategories.map((category) => category.id)].map((categoryId) => (
            <button
              key={categoryId ?? "all"}
              onClick={() => setBrowseCategory(categoryId)}
              aria-pressed={browseCategory === categoryId}
              className={`shrink-0 touch-manipulation rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-100 active:scale-95 ${
                browseCategory === categoryId ? "bg-turmeric text-paper shadow-md shadow-black/20" : "bg-surface text-ink/70 ring-1 ring-ink/10 hover:-translate-y-0.5 hover:ring-turmeric/40"
              }`}
            >
              {categoryId === null
                ? locale === "ar" ? "الكل" : "All"
                : restaurantCategories.find((category) => category.id === categoryId)?.[locale === "ar" ? "ar" : "en"]}
            </button>
          ))}
        </div>
      </div>}

      <div id="nearby" className="mb-4 mt-6 flex items-center justify-between gap-3 scroll-mt-8">
        {!fullPage && (
          <span className="text-sm text-ink/55" aria-live="polite">
            {locale === "ar" ? `${list.length} ${list.length === 1 ? "مطعم" : "مطاعم"}` : `${list.length} ${list.length === 1 ? "restaurant" : "restaurants"}`}
          </span>
        )}
        {fullPage && (
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-sm text-ink/55" aria-live="polite">
              {locale === "ar" ? `${list.length} ${list.length === 1 ? "مطعم" : "مطاعم"}` : `${list.length} ${list.length === 1 ? "restaurant" : "restaurants"}`}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink/55 transition hover:bg-surface-raised hover:text-ink"
            >
              {locale === "ar" ? "إعادة ضبط" : "Reset"}
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (fullPage) setSortOrder("nearest");
            requestLocation();
          }}
          disabled={locationStatus === "loading"}
          className="inline-flex touch-manipulation items-center gap-2 rounded-full bg-turmeric px-4 py-2.5 text-sm font-bold text-paper transition-colors duration-100 active:scale-95 hover:bg-sumac disabled:cursor-wait disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-current">
            <path d="M10 1.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5 6.2 10.2 6.2 10.2s6.2-5.7 6.2-10.2A6.2 6.2 0 0 0 10 1.8Zm0 8.5a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
          </svg>
          {locationStatus === "loading" ? (locale === "ar" ? "جاري تحديد موقعك..." : "Finding your location...") : userLocation ? (locale === "ar" ? "تحديث موقعي" : "Update my location") : (locale === "ar" ? "اعرض الأقرب إليّ" : "Show nearest")}
        </button>
      </div>
      {locationMessage && (
        <p role="alert" className="mb-4 rounded-2xl border border-sumac/30 bg-sumac/10 px-4 py-3 text-sm text-ink/80">
          {locationMessage}
        </p>
      )}
      {locationRequested && !coordinatesAvailable && (
        <p role="status" className="mb-4 rounded-2xl border border-turmeric/20 bg-turmeric/10 px-4 py-3 text-sm text-ink/75">
          {locale === "ar" ? <>لتفعيل المسافات، شغّل <span dir="ltr">supabase/schema.sql</span> في Supabase ثم أضف إحداثيات كل مطعم.</> : <>To enable distances, run <span dir="ltr">supabase/schema.sql</span> in Supabase and add each restaurant&apos;s coordinates.</>}
        </p>
      )}
      {coordinatesAvailable && userLocation && list.length > 0 && list.every(({ distance }) => distance === null) && (
        <p role="status" className="mb-4 rounded-2xl border border-turmeric/20 bg-turmeric/10 px-4 py-3 text-sm text-ink/75">
          {locale === "ar" ? "تم تحديد موقعك، لكن مواقع المطاعم غير محددة بعد. أضف إحداثيات المطاعم لعرض المسافات وترتيبها." : "Your location was found, but restaurant locations are missing. Add coordinates to show distances and sort by proximity."}
        </p>
      )}

      {list.length > 0 ? (
        <>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRestaurants.map(({ restaurant: r, distance }) => {
            const categories = getMenuCategories(r);
            const itemCount = r.menuItemCount ?? categories.reduce((total, category) => total + (category.items ?? []).length, 0);
            const priceRange = r.menuPriceRange ?? getPriceRange(categories, r.priceRangeMin, r.priceRangeMax);
            const areaName = locale === "en" ? r.areaEn || r.area : r.area;
            const locationLabel = fullPage
              ? [r.city, areaName].filter((value): value is string => Boolean(value?.trim())).join(" · ")
              : r.city;

            return (
              <li key={r.slug} className="flex flex-col">
                <Link
                  href={`/${encodeURIComponent(r.slug)}`}
                  className="restaurant-card group flex h-full touch-manipulation flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-sm shadow-black/20 transition duration-200 active:scale-[0.99] hover:-translate-y-0.5 hover:border-turmeric/30 hover:shadow-xl hover:shadow-black/30"
                >
                  <span className="restaurant-art relative block aspect-[2/1] shrink-0 overflow-hidden">
                    {r.coverImage && (
                      <Image
                        src={r.coverImage}
                        alt={locale === "ar" ? `منيو وصورة غلاف مطعم ${r.name}${r.area ? ` - ${r.area}` : r.city ? ` - ${r.city}` : ""}${r.restaurantCategories?.[0] ? ` - ${r.restaurantCategories[0]}` : ""}` : `${r.name} restaurant menu and cover${r.areaEn || r.area ? ` - ${r.areaEn || r.area}` : r.city ? ` - ${r.city}` : ""}${r.restaurantCategories?.[0] ? ` - ${r.restaurantCategories[0]}` : ""}`}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        unoptimized={!isSupabaseStorageImage(r.coverImage)}
                        className="object-cover"
                      />
                    )}
                    {r.slug === lastVisitedSlug && (
                      <span className="absolute start-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="1.7">
                          <path d="M10 5v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
                          <circle cx="10" cy="10" r="7.5" />
                        </svg>
                        {locale === "ar" ? "آخر مطعم زرته" : "Last visited"}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col p-4 sm:p-5">
                    <span className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        {r.logo && (
                          <Image
                            src={r.logo}
                            alt={locale === "ar" ? `شعار مطعم ${r.name}` : `${r.name} restaurant logo`}
                            width={44}
                            height={44}
                            sizes="44px"
                            unoptimized={!isSupabaseStorageImage(r.logo)}
                            className="h-11 w-11 shrink-0 rounded-xl border border-white/10 bg-slate-800 object-cover"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-white">{r.name}</span>
                          <span
                            className="mt-1 inline-flex items-center gap-1 text-xs text-slate-300"
                            aria-label={locale === "ar" ? `التقييم ${r.reviewCount ? r.averageRating?.toFixed(1) : "لا يوجد"} من 5، ${r.reviewCount ?? 0} تقييم` : `Rating ${r.reviewCount ? r.averageRating?.toFixed(1) : "none"} out of 5, ${r.reviewCount ?? 0} reviews`}
                          >
                            <span aria-hidden="true" className="text-turmeric">★</span>
                            <span className="tabular-nums">{r.reviewCount ? r.averageRating?.toFixed(1) : "—"}</span>
                            <span className="text-slate-400">({r.reviewCount ?? 0})</span>
                          </span>
                        </span>
                      </span>
                      <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.06] text-slate-300 transition group-hover:bg-turmeric group-hover:text-slate-950">{locale === "ar" ? "←" : "→"}</span>
                    </span>
                    <span className="mt-3 line-clamp-2 min-h-12 text-sm leading-6 text-slate-300">{r.tagline}</span>
                    {(r.isOpenNow !== null && r.isOpenNow !== undefined || hasWorkingHours(r.workingHours)) && (
                      <RestaurantOpeningStatus
                        workingHours={r.workingHours}
                        fallbackIsOpen={r.isOpenNow ?? null}
                        initialStatus={getOpeningStatus(r.workingHours, r.isOpenNow)}
                        locale={locale}
                      />
                    )}
                    {r.restaurantCategories && r.restaurantCategories.length > 0 && (
                      <span className="mt-3 flex flex-wrap gap-1.5">
                        {r.restaurantCategories.map((category) => (
                          <span key={category} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300">
                            {category}
                          </span>
                        ))}
                      </span>
                    )}
                    <span className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-3 text-sm text-slate-400">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-current text-sumac">
                          <path d="M10 1.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5 6.2 10.2 6.2 10.2s6.2-5.7 6.2-10.2A6.2 6.2 0 0 0 10 1.8Zm0 8.5a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
                        </svg>
                        <span className="truncate">{locationLabel}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs">{locale === "ar" ? `${itemCount} أصناف` : `${itemCount} items`}</span>
                    </span>
                    {priceRange && (
                      <span
                        className="mt-3 inline-flex max-w-full self-start whitespace-nowrap rounded-full border border-turmeric/25 bg-turmeric/10 px-2.5 py-1 text-xs font-bold tabular-nums text-turmeric"
                        dir="ltr"
                        aria-label={locale === "ar" ? `نطاق أسعار الوجبات الفردية ${formatPriceRange(priceRange, locale)}` : `Individual meal price range ${formatPriceRange(priceRange, locale)}`}
                      >
                        {formatPriceRange(priceRange, locale)}
                      </span>
                    )}
                    {userLocation && (
                      <span className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/[0.05] px-3 py-2.5 text-sm">
                        <span className="flex items-center gap-2 font-medium text-slate-300">
                          <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4 fill-current text-turmeric">
                            <path d="M10 1.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5 6.2 10.2 6.2 10.2s6.2-5.7 6.2-10.2A6.2 6.2 0 0 0 10 1.8Zm0 8.5a2.3 2.3 0 1 1 0-4.6 2.3 2.3 0 0 1 0 4.6Z" />
                          </svg>
                          {locale === "ar" ? "المسافة من موقعك" : "Distance from you"}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-white">
                          {distance !== null ? (locale === "ar" ? `${formatDistance(distance, locale)} منك` : `${formatDistance(distance, locale)} away`) : (locale === "ar" ? "الموقع غير محدد" : "Location unavailable")}
                        </span>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      {list.length > visibleCount && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + 12)}
            className="rounded-full border border-ink/10 bg-surface px-5 py-2.5 text-sm font-semibold text-ink/70 transition hover:border-turmeric/40 hover:text-ink"
          >
            {locale === "ar" ? "عرض المزيد من المطاعم" : "Show more restaurants"}
          </button>
        </div>
      )}
        </>
      ) : menuSearchLoading ? (
        <p role="status" className="rounded-3xl border border-dashed border-ink/15 bg-surface/70 px-6 py-14 text-center text-sm text-ink/55">
          {locale === "ar" ? "جارٍ البحث في أصناف المنيو..." : "Searching menu items..."}
        </p>
      ) : (
        <div className="rounded-3xl border border-dashed border-ink/15 bg-surface/70 px-6 py-14 text-center">
          <span aria-hidden="true" className="text-4xl">🔎</span>
          <p className="mt-3 font-bold">{fullPage
            ? locale === "ar" ? "لا توجد نتائج مطابقة" : "No matching restaurants"
            : locale === "ar" ? "ما لقينا نتائج" : "No results found"}</p>
          <p className="mt-1 text-sm text-ink/55">{locale === "ar" ? "جرّب كلمة ثانية أو اختر فئة طعام مختلفة." : "Try another search or choose a different food category."}</p>
          {fullPage && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-full bg-turmeric px-4 py-2.5 text-sm font-bold text-[#241300] transition hover:bg-[#FFB52E]"
            >
              {locale === "ar" ? "إعادة ضبط الفلاتر" : "Reset filters"}
            </button>
          )}
        </div>
      )}

      {showMap && (
        <div className="mt-10">
        <div className="mb-4">
          <h3 className="font-bold">{locale === "ar" ? "المطاعم على الخريطة" : "Restaurants on the map"}</h3>
        </div>
        <div className="overflow-hidden rounded-3xl border border-ink/10 shadow-lg shadow-black/20">
          <RestaurantMap
            restaurants={mapRestaurants}
            locale={locale}
            userLocation={userLocation}
            locationLoading={locationStatus === "loading"}
            onRequestLocation={requestLocation}
          />
        </div>
        {list.length > 0 && list.every(({ restaurant }) =>
          typeof restaurant.latitude !== "number" ||
          !Number.isFinite(restaurant.latitude) ||
          Math.abs(restaurant.latitude) > 90 ||
          typeof restaurant.longitude !== "number" ||
          !Number.isFinite(restaurant.longitude) ||
          Math.abs(restaurant.longitude) > 180
        ) && (
          <p className="mt-3 text-sm text-ink/50">
            {locale === "ar" ? "أضف إحداثيات المطاعم لعرض مواقعها على الخريطة." : "Add restaurant coordinates to show their locations on the map."}
          </p>
        )}
      </div>
      )}
    </section>
  );
}

function getDistance(
  origin: { latitude: number; longitude: number },
  restaurant: Restaurant,
): number | null {
  const { latitude, longitude } = restaurant;
  if (latitude == null || longitude == null) return null;
  return calculateDistance(origin, { latitude, longitude });
}

function formatDistance(distance: number, locale: Locale): string {
  if (distance < 1) return locale === "ar" ? `${Math.round(distance * 1000)} م` : `${Math.round(distance * 1000)} m`;
  return locale === "ar" ? `${distance.toFixed(1)} كم` : `${distance.toFixed(1)} km`;
}
