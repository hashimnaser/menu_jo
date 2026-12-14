"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Brand from "@/components/Brand";
import {
  getRestaurantCategoryIds,
  getUnmappedRestaurantCategories,
  restaurantCategories,
  type PreservedRestaurantCategory,
  type RestaurantCategoryId,
} from "@/lib/restaurant-categories";
import {
  generateRestaurantSeoDescription,
  generateRestaurantSeoTitle,
  resolveRestaurantSeoDescription,
  resolveRestaurantSeoTitle,
} from "@/lib/restaurant-seo";

const weekdays = [
  ["sunday", "الأحد"],
  ["monday", "الإثنين"],
  ["tuesday", "الثلاثاء"],
  ["wednesday", "الأربعاء"],
  ["thursday", "الخميس"],
  ["friday", "الجمعة"],
  ["saturday", "السبت"],
] as const;

const mealTypes = [
  "شاورما",
  "بروستد",
  "منسف",
  "برغر",
  "سناك",
  "زنجر",
  "مقبلات",
  "فاهيتا",
  "دجاج مشوي",
  "أرز ودجاج",
  "مشروبات",
  "أخرى",
] as const;
const serviceOptions = [
  { value: "dine_in", label: "محلي" },
  { value: "takeaway", label: "تيك أوي" },
  { value: "delivery", label: "توصيل" },
] as const;

type MenuItem = {
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  price: string;
  image: string;
  tags: string;
  isAvailable: boolean;
  mealType: string;
};
type MenuCategory = { name: string; nameEn: string; items: MenuItem[] };
type PendingExit = { kind: "close" } | { kind: "link"; href: string } | { kind: "history" };
type WorkingHours = Record<string, { open: string; close: string }>;
type LocationOption = { id: string; name_ar: string; name_en: string | null; slug: string };
type AreaOption = LocationOption & { city_id: string };
type AdminBranch = {
  branchName: string;
  branchNameEn: string;
  cityId: string;
  areaId: string;
  address: string;
  addressEn: string;
  latitude: string;
  longitude: string;
  googleMapsUrl: string;
  phone: string;
  whatsapp: string;
  workingHours: WorkingHours;
  isOpen: boolean;
};

const blankItem = (): MenuItem => ({
  name: "", nameEn: "", description: "", descriptionEn: "", price: "", image: "", tags: "", isAvailable: true, mealType: "أخرى",
});
const blankCategory = (): MenuCategory => ({ name: "", nameEn: "", items: [blankItem()] });
const fieldClass = "mt-2 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500";
const labelClass = "block text-sm font-medium text-slate-200";

function Field({
  label, value, onChange, required, placeholder, type = "text", dir, language = "ar",
  step, min,
  max,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  type?: string;
  language?: "ar" | "en";
  dir?: "ltr" | "rtl";
  step?: string;
  min?: string;
  max?: string;
}) {
  return (
    <label className={labelClass}>
      <span className="flex items-center justify-between gap-2">
        {label}
        <span aria-hidden="true" className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${language === "en" ? "bg-sky-400/10 text-sky-200" : "bg-emerald-400/10 text-emerald-200"}`}>
          {language === "en" ? "EN" : "ع"}
        </span>
      </span>
      <input
        type={type}
        lang={language}
        step={step}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        placeholder={placeholder}
        dir={dir ?? (language === "en" ? "ltr" : "rtl")}
        className={`${fieldClass} transition focus:border-amber-300/60 focus:outline-none focus:ring-2 focus:ring-amber-300/10`}
      />
    </label>
  );
}

export default function RestaurantEditor({
  restaurantId,
  onCancel,
  onSaved,
}: {
  restaurantId?: string;
  onCancel?: () => void;
  onSaved?: () => void;
}) {
  const [cities, setCities] = useState<LocationOption[]>([]);
  const [areas, setAreas] = useState<AreaOption[]>([]);
  const blankBranch = (): AdminBranch => ({
    branchName: "الفرع الرئيسي",
    branchNameEn: "",
    cityId: "",
    areaId: "",
    address: "",
    addressEn: "",
    latitude: "",
    longitude: "",
    googleMapsUrl: "",
    phone: "",
    whatsapp: "",
    workingHours: {},
    isOpen: true,
  });
  const [branches, setBranches] = useState<AdminBranch[]>([blankBranch()]);
  const [form, setForm] = useState({
    name: "", nameEn: "", slug: "", cuisine: "", cuisineEn: "", location: "", locationEn: "",
    latitude: "", longitude: "", googleMapsUrl: "",
    description: "", seoTitle: "", seoDescription: "", priceRangeMin: "", priceRangeMax: "", coverImage: "", logo: "", whatsapp: "",
    instagramUrl: "", facebookUrl: "", tiktokUrl: "",
  });
  const [selectedRestaurantCategories, setSelectedRestaurantCategories] = useState<RestaurantCategoryId[]>([]);
  const [preservedRestaurantCategories, setPreservedRestaurantCategories] = useState<PreservedRestaurantCategory[]>([]);
  const [serviceTypes, setServiceTypes] = useState<string[]>(["dine_in", "takeaway", "delivery"]);
  const [phones, setPhones] = useState([""]);
  const [hours, setHours] = useState<WorkingHours>({});
  const [isOpenNow, setIsOpenNow] = useState(true);
  const [isPublished, setIsPublished] = useState(false);
  const [categories, setCategories] = useState<MenuCategory[]>([blankCategory()]);
  const [openCategories, setOpenCategories] = useState<Set<number>>(() => new Set());
  const [openItems, setOpenItems] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingRestaurant, setLoadingRestaurant] = useState(Boolean(restaurantId));
  const [uploadingImages, setUploadingImages] = useState(0);
  const [isDirty, setIsDirty] = useState(false);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingExit, setPendingExit] = useState<PendingExit | null>(null);
  const dirtyRef = useRef(false);
  const allowLeavingRef = useRef(false);
  const historyGuardActiveRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    void fetch("/api/admin/restaurants?options=1")
      .then(async (response) => {
        const result = await response.json() as {
          error?: string;
          cities?: LocationOption[];
          areas?: AreaOption[];
        };
        if (!response.ok) throw new Error(result.error ?? "تعذر تحميل المدن والمناطق.");
        setCities(result.cities ?? []);
        setAreas(result.areas ?? []);
      })
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : "تعذر تحميل المدن والمناطق.");
      });
  }, []);

  useEffect(() => {
    if (!restaurantId) return;
    const controller = new AbortController();
    setLoadingRestaurant(true);
    setError("");

    void fetch(`/api/admin/restaurants?id=${encodeURIComponent(restaurantId)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as {
          error?: string;
          restaurant?: {
            name: string;
            name_en: string | null;
            slug: string;
            cuisine: string | null;
            cuisine_en: string | null;
            restaurant_categories: string[] | null;
            restaurant_categories_en: string[] | null;
            location: string | null;
            location_en: string | null;
            latitude: number | null;
            longitude: number | null;
            google_maps_url: string | null;
            description: string | null;
            price_range_min: number | null;
            price_range_max: number | null;
            service_types: string[] | null;
            instagram_url: string | null;
            facebook_url: string | null;
            tiktok_url: string | null;
            cover_image: string | null;
            cover_url: string | null;
            logo: string | null;
            phone: string | null;
            whatsapp: string | null;
            working_hours: unknown;
            is_open_now: boolean;
            is_published: boolean;
            seo_title: string | null;
            seo_description: string | null;
            categories: Array<{
              name: string;
              name_en: string | null;
              items: Array<{
                name_ar: string;
                name_en: string | null;
                description_ar: string | null;
                description_en: string | null;
                price: number;
                image_url: string | null;
                tags: string[];
                is_available: boolean;
                meal_type: string;
              }>;
            }>;
            branches: Array<{
              id: string;
              area_id: string;
              branch_name_ar: string;
              branch_name_en: string | null;
              address_ar: string | null;
              address_en: string | null;
              google_maps_url: string | null;
              latitude: number | null;
              longitude: number | null;
              phone: string | null;
              whatsapp: string | null;
              working_hours: unknown;
              is_open: boolean;
              areas: { city_id: string } | null;
            }>;
          };
        };
        if (!response.ok || !result.restaurant) {
          throw new Error(result.error ?? "تعذر تحميل بيانات المطعم.");
        }

        const restaurant = result.restaurant;
        setForm({
          name: restaurant.name,
          nameEn: restaurant.name_en ?? "",
          slug: restaurant.slug,
          cuisine: restaurant.cuisine ?? "",
          cuisineEn: restaurant.cuisine_en ?? "",
          location: restaurant.location ?? "",
          locationEn: restaurant.location_en ?? "",
          latitude: restaurant.latitude == null ? "" : String(restaurant.latitude),
          longitude: restaurant.longitude == null ? "" : String(restaurant.longitude),
          googleMapsUrl: restaurant.google_maps_url ?? "",
          description: restaurant.description ?? "",
          seoTitle: restaurant.seo_title ?? "",
          seoDescription: restaurant.seo_description ?? "",
          priceRangeMin: restaurant.price_range_min == null ? "" : String(restaurant.price_range_min),
          priceRangeMax: restaurant.price_range_max == null ? "" : String(restaurant.price_range_max),
          coverImage: restaurant.cover_url ?? restaurant.cover_image ?? "",
          logo: restaurant.logo ?? "",
          whatsapp: restaurant.whatsapp ?? "",
          instagramUrl: restaurant.instagram_url ?? "",
          facebookUrl: restaurant.facebook_url ?? "",
          tiktokUrl: restaurant.tiktok_url ?? "",
        });
        const storedRestaurantCategories = restaurant.restaurant_categories ?? [];
        const storedRestaurantCategoriesEn = restaurant.restaurant_categories_en ?? [];
        setSelectedRestaurantCategories(getRestaurantCategoryIds([
          ...storedRestaurantCategories,
          ...storedRestaurantCategoriesEn,
          restaurant.cuisine,
          restaurant.cuisine_en,
        ]));
        setPreservedRestaurantCategories(
          getUnmappedRestaurantCategories(storedRestaurantCategories, storedRestaurantCategoriesEn),
        );
        setServiceTypes(restaurant.service_types ?? []);
        const phones = (restaurant.phone ?? "").split(/[,;|/\n]+/).map((phone) => phone.trim()).filter(Boolean);
        setPhones(phones.length ? phones : [""]);
        setHours(
          typeof restaurant.working_hours === "object" &&
            restaurant.working_hours !== null &&
            !Array.isArray(restaurant.working_hours)
            ? restaurant.working_hours as WorkingHours
            : {},
        );
        setIsOpenNow(restaurant.is_open_now);
        setIsPublished(restaurant.is_published ?? false);
        setCategories(restaurant.categories.length
          ? restaurant.categories.map((category) => ({
            name: category.name,
            nameEn: category.name_en ?? "",
            items: (category.items ?? []).length
              ? (category.items ?? []).map((item) => ({
                name: item.name_ar,
                nameEn: item.name_en ?? "",
                description: item.description_ar ?? "",
                descriptionEn: item.description_en ?? "",
                price: String(item.price),
                image: item.image_url ?? "",
                tags: item.tags.join(", "),
                isAvailable: item.is_available,
                mealType: item.meal_type ?? "أخرى",
              }))
              : [blankItem()],
          }))
          : [blankCategory()]);
        setBranches(restaurant.branches?.length
          ? restaurant.branches.map((branch) => ({
            branchName: branch.branch_name_ar,
            branchNameEn: branch.branch_name_en ?? "",
            cityId: branch.areas?.city_id ?? "",
            areaId: branch.area_id,
            address: branch.address_ar ?? "",
            addressEn: branch.address_en ?? "",
            latitude: branch.latitude == null ? "" : String(branch.latitude),
            longitude: branch.longitude == null ? "" : String(branch.longitude),
            googleMapsUrl: branch.google_maps_url ?? "",
            phone: branch.phone ?? "",
            whatsapp: branch.whatsapp ?? "",
            workingHours: typeof branch.working_hours === "object" && branch.working_hours !== null && !Array.isArray(branch.working_hours)
              ? branch.working_hours as WorkingHours
              : {},
            isOpen: branch.is_open,
          }))
          : [blankBranch()]);
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : "تعذر تحميل بيانات المطعم.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingRestaurant(false);
      });

    return () => controller.abort();
  }, [restaurantId]);

  useEffect(() => {
    if (!isDirty) return;
    const editorUrl = window.location.href;
    window.history.pushState({ ...window.history.state, menujoEditorGuard: true }, "", editorUrl);
    historyGuardActiveRef.current = true;

    const handlePopState = () => {
      if (allowLeavingRef.current || !dirtyRef.current) return;
      window.history.pushState({ ...window.history.state, menujoEditorGuard: true }, "", editorUrl);
      historyGuardActiveRef.current = true;
      setPendingExit({ kind: "history" });
      setShowUnsavedDialog(true);
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (allowLeavingRef.current || !dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    const handleDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.origin !== window.location.origin) return;
      if (link.href === window.location.href) return;

      event.preventDefault();
      event.stopPropagation();
      setPendingExit({ kind: "link", href: link.href });
      setShowUnsavedDialog(true);
    };

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
      if (
        historyGuardActiveRef.current &&
        window.location.href === editorUrl &&
        !allowLeavingRef.current
      ) {
        historyGuardActiveRef.current = false;
        window.history.back();
      }
    };
  }, [isDirty]);

  useEffect(() => {
    if (!onCancel) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      requestClose();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onCancel]);

  function markDirty() {
    dirtyRef.current = true;
    setIsDirty(true);
  }

  function requestClose() {
    if (!dirtyRef.current) {
      onCancel?.();
      return;
    }
    setPendingExit({ kind: "close" });
    setShowUnsavedDialog(true);
  }

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleRestaurantCategory(categoryId: RestaurantCategoryId) {
    setSelectedRestaurantCategories((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
  }

  function updateCategory(index: number, key: "name" | "nameEn", value: string) {
    setCategories((current) => current.map((category, i) => i === index ? { ...category, [key]: value } : category));
  }

  function updateItem(categoryIndex: number, itemIndex: number, key: keyof MenuItem, value: string) {
    setCategories((current) => current.map((category, i) => i !== categoryIndex ? category : {
      ...category,
      items: category.items.map((item, j) => j === itemIndex ? { ...item, [key]: value } : item),
    }));
  }

  function updateBranch(index: number, key: keyof AdminBranch, value: string | boolean) {
    setBranches((current) => current.map((branch, i) => i === index ? { ...branch, [key]: value } : branch));
  }

  const primaryBranch = branches[0];
  const primaryArea = areas.find((area) => area.id === primaryBranch?.areaId);
  const primaryCity = cities.find((city) => city.id === (primaryArea?.city_id ?? primaryBranch?.cityId));
  const seoPreviewLocation = [primaryCity?.name_ar, primaryArea?.name_ar].filter(Boolean).join(" - ") || form.location.trim();
  const seoPreviewContext = {
    locale: "ar" as const,
    name: form.name.trim() || "اسم المطعم",
    branchName: primaryBranch?.branchName.trim(),
    location: seoPreviewLocation,
    category: form.cuisine.trim(),
    description: form.description.trim(),
  };
  const seoTitlePreview = resolveRestaurantSeoTitle(
    form.seoTitle,
    generateRestaurantSeoTitle(seoPreviewContext),
  );
  const seoDescriptionPreview = resolveRestaurantSeoDescription(
    form.seoDescription,
    generateRestaurantSeoDescription(seoPreviewContext),
  );

  function addCategory() {
    const newIndex = categories.length;
    setCategories((current) => [...current, blankCategory()]);
    setOpenCategories((current) => new Set(current).add(newIndex));
    setOpenItems((current) => new Set(current).add(`${newIndex}:0`));
  }

  function removeCategory(index: number) {
    setCategories((current) => current.filter((_, i) => i !== index));
    setOpenCategories(new Set());
    setOpenItems(new Set());
  }

  function addItem(categoryIndex: number) {
    const newIndex = categories[categoryIndex].items.length;
    setCategories((current) => current.map((category, i) =>
      i === categoryIndex ? { ...category, items: [...category.items, blankItem()] } : category,
    ));
    setOpenItems((current) => new Set(current).add(`${categoryIndex}:${newIndex}`));
  }

  function removeItem(categoryIndex: number, itemIndex: number) {
    setCategories((current) => current.map((category, i) =>
      i === categoryIndex
        ? { ...category, items: category.items.filter((_, j) => j !== itemIndex) }
        : category,
    ));
    setOpenItems((current) => new Set(
      [...current].filter((key) => Number(key.split(":")[0]) !== categoryIndex),
    ));
  }

  async function persist(): Promise<boolean> {
    setLoading(true);
    setError("");
    setMessage("");

    const latitude = form.latitude.trim() ? Number(form.latitude) : null;
    const longitude = form.longitude.trim() ? Number(form.longitude) : null;
    const invalidBranch = branches.some((branch) =>
      !branch.cityId ||
      !branch.areaId ||
      !branch.branchName.trim() ||
      (branch.latitude.trim() !== "" && !Number.isFinite(Number(branch.latitude))) ||
      (branch.longitude.trim() !== "" && !Number.isFinite(Number(branch.longitude))) ||
      (branch.latitude.trim() === "") !== (branch.longitude.trim() === "")
    );
    if (invalidBranch) {
      setError("أكمل بيانات كل فرع واختر المدينة والمنطقة وأدخل خط العرض والطول معاً.");
      setLoading(false);
      return false;
    }
    if (
      (latitude === null) !== (longitude === null) ||
      (latitude !== null && (!Number.isFinite(latitude) || Math.abs(latitude) > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || Math.abs(longitude) > 180))
    ) {
      setError("أدخل خط العرض والطول معاً، وتأكد أن خط العرض بين -90 و90 وخط الطول بين -180 و180.");
      setLoading(false);
      return false;
    }

    const priceRangeMin = form.priceRangeMin.trim() ? Number(form.priceRangeMin) : null;
    const priceRangeMax = form.priceRangeMax.trim() ? Number(form.priceRangeMax) : null;
    if (
      (priceRangeMin === null) !== (priceRangeMax === null) ||
      (priceRangeMin !== null && (!Number.isFinite(priceRangeMin) || priceRangeMin <= 0)) ||
      (priceRangeMax !== null && (!Number.isFinite(priceRangeMax) || priceRangeMax <= 0)) ||
      (priceRangeMin !== null && priceRangeMax !== null && priceRangeMin > priceRangeMax)
    ) {
      setError("اترك حدّي السعر فارغين للحساب التلقائي، أو أدخلهما معاً بحيث لا يتجاوز الحد الأدنى الحد الأعلى.");
      setLoading(false);
      return false;
    }

    const payload = {
      ...form,
      restaurantCategories: [
        ...restaurantCategories
          .filter((category) => selectedRestaurantCategories.includes(category.id))
          .map((category) => category.ar),
        ...preservedRestaurantCategories.map((category) => category.ar),
      ],
      restaurantCategoriesEn: [
        ...restaurantCategories
          .filter((category) => selectedRestaurantCategories.includes(category.id))
          .map((category) => category.en),
        ...preservedRestaurantCategories.map((category) => category.en),
      ],
      priceRangeMin,
      priceRangeMax,
      serviceTypes,
      latitude,
      longitude,
      googleMapsUrl: form.googleMapsUrl.trim(),
      phones,
      whatsapp: form.whatsapp,
      seoTitle: form.seoTitle,
      seoDescription: form.seoDescription,
      workingHours: hours,
      isOpenNow,
      isPublished,
      branches: branches.map((branch) => ({
        ...branch,
        latitude: branch.latitude.trim() ? Number(branch.latitude) : null,
        longitude: branch.longitude.trim() ? Number(branch.longitude) : null,
      })),
      categories: categories.map((category) => ({
        ...category,
        items: category.items.map((item) => ({
          ...item,
          price: Number(item.price),
          tags: item.tags.split(/[،,]/).map((tag) => tag.trim()).filter(Boolean),
        })),
      })),
    };

    try {
      const response = await fetch("/api/admin/restaurants", {
        method: restaurantId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, ...(restaurantId ? { restaurantId } : {}) }),
      });
      const result = await response.json() as { error?: string; slug?: string };
      if (!response.ok) {
        if (response.status === 401) {
          setError("انتهت جلسة الأدمن. أعد تحميل الصفحة وسجّل الدخول مجدداً.");
        } else {
          setError(result.error ?? "تعذر نشر المطعم.");
        }
        return false;
      }
      if (!restaurantId) {
        setMessage(isPublished
          ? `تم نشر المطعم بنجاح: /${result.slug}`
          : "تم حفظ المطعم كمسودة مخفية.");
      }
      return true;
    } catch (requestError) {
      setError(requestError instanceof Error
        ? `تعذر إكمال الطلب: ${requestError.message}`
        : "تعذر إكمال الطلب بسبب خطأ غير معروف.");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const saved = await persist();
    if (!saved) return;
    dirtyRef.current = false;
    setIsDirty(false);
    onSaved?.();
  }

  async function saveAndLeave() {
    if (!formRef.current?.reportValidity()) return;
    const saved = await persist();
    if (!saved) return;

    const exit = pendingExit;
    dirtyRef.current = false;
    setIsDirty(false);
    setShowUnsavedDialog(false);
    allowLeavingRef.current = exit?.kind === "link" || exit?.kind === "history";

    if (exit?.kind === "link") {
      window.location.replace(exit.href);
    } else if (exit?.kind === "history") {
      window.history.go(-2);
    } else {
      onSaved?.();
    }
    setPendingExit(null);
  }

  function leaveWithoutSaving() {
    const exit = pendingExit;
    dirtyRef.current = false;
    setIsDirty(false);
    setShowUnsavedDialog(false);
    setPendingExit(null);

    if (exit?.kind === "link") {
      allowLeavingRef.current = true;
      window.location.replace(exit.href);
    } else if (exit?.kind === "history") {
      allowLeavingRef.current = true;
      window.history.go(-2);
    } else {
      onCancel?.();
    }
  }

  function continueEditing() {
    setShowUnsavedDialog(false);
    setPendingExit(null);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-9 sm:px-6 sm:pt-12" dir="rtl">
      {onCancel && (
        <div className="-mx-4 -mt-9 mb-8 sm:-mx-6 sm:-mt-12">
          <Brand onBack={requestClose} />
        </div>
      )}
      <header className="mb-8 rounded-3xl border border-white/10 bg-gradient-to-l from-slate-800/90 to-slate-900/70 p-6 sm:p-8">
        <p className="text-sm font-bold text-amber-300">مساحة العمل <span className="mx-1 text-slate-600">/</span> {restaurantId ? "تعديل مطعم" : "إضافة مطعم"}</p>
        <h1 id="restaurant-editor-title" className="mt-3 text-3xl font-bold">{restaurantId ? "تعديل بيانات المطعم" : "إضافة مطعم جديد"}</h1>
        <p className="mt-2 text-sm leading-7 text-slate-300">{restaurantId ? "عدّل بيانات المطعم والمنيو وحالة ظهوره للزوار." : "أدخل بيانات المطعم والمنيو واختر ما إذا كان سيظهر للزوار."}</p>
        <p className="mt-3 text-xs leading-6 text-slate-400">حقول العربي والإنجليزي منفصلة. على الهاتف قد يقترح المتصفح لوحة المفاتيح المناسبة لكل حقل.</p>
      </header>

      <form
        ref={formRef}
        onSubmit={submit}
        onChangeCapture={markDirty}
        onClickCapture={(event) => {
          if (!(event.target instanceof Element)) return;
          const button = event.target.closest<HTMLButtonElement>('button[type="button"]');
          if (button && button.dataset.noDirty !== "true") markDirty();
        }}
        onInvalidCapture={(event) => {
          let element = event.target instanceof HTMLElement ? event.target.parentElement : null;
          while (element) {
            if (element instanceof HTMLDetailsElement) element.open = true;
            element = element.parentElement;
          }
        }}
        className="space-y-6"
      >
        <div className="sticky top-0 z-30 -mx-5 border-b border-white/10 bg-slate-950/95 px-5 py-3 shadow-lg backdrop-blur sm:-mx-7 sm:flex sm:justify-end">
          <button type="submit" disabled={loading || loadingRestaurant || uploadingImages > 0} className="w-full rounded-xl bg-amber-400 px-5 py-3 font-bold text-slate-950 disabled:cursor-wait disabled:opacity-60 sm:w-auto">
            {loading ? (restaurantId ? "جارٍ حفظ التعديلات..." : "جارٍ الحفظ...") : (restaurantId ? "حفظ التعديلات والعودة" : isPublished ? "حفظ ونشر" : "حفظ كمسودة")}
          </button>
        </div>
        {loadingRestaurant && <p role="status" className="text-sm text-slate-300">جارٍ تحميل بيانات المطعم...</p>}
        <details className="group rounded-3xl border border-white/10 bg-slate-800/70 p-5 shadow-lg shadow-black/10 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400/10 text-amber-300">١</span>بيانات المطعم</h2>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-none stroke-amber-300 transition-transform group-open:rotate-180" strokeWidth="1.8">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="اسم المطعم بالعربي" value={form.name} onChange={(v) => update("name", v)} required />
            <Field label="اسم المطعم بالإنجليزي" value={form.nameEn} onChange={(v) => update("nameEn", v)} language="en" />
            <Field
              label="Slug فريد للرابط"
              value={form.slug}
              onChange={(v) => update("slug", v.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
              required
              placeholder="مثال: amman-grill"
              dir="ltr"
              language="en"
            />
            <label className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 sm:col-span-2">
              <span>
                <span className="block text-sm font-medium text-slate-100">حالة النشر</span>
                <span className="mt-1 block text-xs leading-5 text-slate-400">المطعم المخفي لا يظهر للزوار ولا يدخل خريطة الموقع.</span>
              </span>
              <span className="flex shrink-0 items-center gap-3">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${isPublished ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-400/15 text-amber-300"}`}>
                  {isPublished ? "منشور" : "مخفي (مسودة)"}
                </span>
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(event) => setIsPublished(event.target.checked)}
                  aria-label="نشر المطعم للزوار"
                  className="h-4 w-4 accent-amber-400"
                />
              </span>
            </label>
            <Field label="التصنيف / المطبخ بالعربي" value={form.cuisine} onChange={(v) => update("cuisine", v)} required />
            <Field label="التصنيف / المطبخ بالإنجليزي" value={form.cuisineEn} onChange={(v) => update("cuisineEn", v)} language="en" />
            <fieldset className="rounded-xl border border-white/10 p-4 sm:col-span-2">
              <legend className="px-2 text-sm font-medium text-slate-200">تصنيفات المطعم</legend>
              <p className="text-xs leading-6 text-slate-400">اختر جميع التصنيفات التي تنطبق على المطعم؛ ستظهر باللغة النشطة للزائر.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {restaurantCategories.map((category) => (
                  <label key={category.id} className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900/70 px-3 py-2.5 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={selectedRestaurantCategories.includes(category.id)}
                      onChange={() => toggleRestaurantCategory(category.id)}
                      className="h-4 w-4 accent-amber-400"
                    />
                    <span>{category.ar}</span>
                    <span dir="ltr" className="ms-auto text-xs text-slate-400">{category.en}</span>
                  </label>
                ))}
              </div>
              {preservedRestaurantCategories.length > 0 && (
                <p className="mt-3 text-xs leading-6 text-slate-400">
                  ستبقى {preservedRestaurantCategories.length} قيمة تصنيف قديمة غير مطابقة محفوظة دون تغيير.
                </p>
              )}
            </fieldset>
            <Field label="المنطقة / العنوان بالعربي" value={form.location} onChange={(v) => update("location", v)} required />
            <Field label="العنوان بالإنجليزي" value={form.locationEn} onChange={(v) => update("locationEn", v)} language="en" />
            <Field label="رابط الموقع على خرائط Google" value={form.googleMapsUrl} onChange={(v) => update("googleMapsUrl", v)} type="url" dir="ltr" language="en" placeholder="https://maps.google.com/..." />
            <div className="grid gap-4 sm:grid-cols-2 sm:col-span-2">
              <Field label="خط العرض (Latitude)" value={form.latitude} onChange={(v) => update("latitude", v)} type="number" step="any" min="-90" max="90" dir="ltr" language="en" />
              <Field label="خط الطول (Longitude)" value={form.longitude} onChange={(v) => update("longitude", v)} type="number" step="any" min="-180" max="180" dir="ltr" language="en" />
            </div>
            <p className="text-xs leading-6 text-slate-400 sm:col-span-2">أدخل الإحداثيات معاً لتحديد دبوس المطعم على الخريطة؛ يمكنك نسخها من Google Maps.</p>
            <fieldset className="rounded-xl border border-white/10 p-4 sm:col-span-2">
              <legend className="px-2 text-sm font-medium text-slate-200">نطاق السعر اليدوي بالدينار (اختياري)</legend>
              <p className="text-xs leading-6 text-slate-400">اترك الحدين فارغين ليُحسب النطاق تلقائياً من المنيو، أو أدخلهما معاً.</p>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <Field
                  label="أدنى سعر (د.أ)"
                  value={form.priceRangeMin}
                  onChange={(value) => update("priceRangeMin", value)}
                  type="number"
                  step="0.01"
                  min="0.01"
                  dir="ltr"
                  language="en"
                />
                <Field
                  label="أعلى سعر (د.أ)"
                  value={form.priceRangeMax}
                  onChange={(value) => update("priceRangeMax", value)}
                  type="number"
                  step="0.01"
                  min="0.01"
                  dir="ltr"
                  language="en"
                />
              </div>
            </fieldset>
            <fieldset className="rounded-xl border border-white/10 p-4">
              <legend className="px-2 text-sm font-medium text-slate-200">أنواع الخدمة</legend>
              <div className="mt-2 flex flex-wrap gap-4">
                {serviceOptions.map((service) => (
                  <label key={service.value} className="flex items-center gap-2 text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={serviceTypes.includes(service.value)}
                      onChange={(event) => setServiceTypes((current) =>
                        event.target.checked
                          ? [...current, service.value]
                          : current.filter((value) => value !== service.value),
                      )}
                      className="h-4 w-4 accent-amber-400"
                    />
                    {service.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="رابط إنستغرام" value={form.instagramUrl} onChange={(v) => update("instagramUrl", v)} type="url" dir="ltr" language="en" placeholder="https://instagram.com/..." />
            <Field label="رابط فيسبوك" value={form.facebookUrl} onChange={(v) => update("facebookUrl", v)} type="url" dir="ltr" language="en" placeholder="https://facebook.com/..." />
            <Field label="رابط تيك توك" value={form.tiktokUrl} onChange={(v) => update("tiktokUrl", v)} type="url" dir="ltr" language="en" placeholder="https://tiktok.com/@..." />
            <ImageUpload
              label="صورة الغلاف"
              helperText="المقاس المعتمد: 1200 × 600 بكسل (نسبة 2:1)، وسيتم قص الزوائد تلقائياً."
              value={form.coverImage}
              onChange={(v) => update("coverImage", v)}
              onUploadingChange={(uploading) => setUploadingImages((count) => count + (uploading ? 1 : -1))}
            />
            <ImageUpload
              label="شعار المطعم"
              value={form.logo}
              onChange={(v) => update("logo", v)}
              onUploadingChange={(uploading) => setUploadingImages((count) => count + (uploading ? 1 : -1))}
            />
            <label className={`${labelClass} sm:col-span-2`}>
              وصف مختصر
              <textarea
                value={form.description}
                onChange={(event) => update("description", event.target.value)}
                lang="ar"
                dir="rtl"
                rows={3}
                maxLength={500}
                className={fieldClass}
              />
            </label>
          </div>
        </details>

        <details className="group rounded-3xl border border-white/10 bg-slate-800/70 p-5 shadow-lg shadow-black/10 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
            <h2 className="text-xl font-bold">إعدادات SEO متقدمة (اختياري)</h2>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-none stroke-amber-300 transition-transform group-open:rotate-180" strokeWidth="1.8">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="mt-5 space-y-4">
            <label className={labelClass}>
              <span className="flex items-center justify-between gap-3">
                <span>عنوان مخصص لمحركات البحث (SEO Title)</span>
                <span className="text-xs text-slate-400">{form.seoTitle.length}/60</span>
              </span>
              <span className="mt-1 block text-xs leading-5 text-slate-400">اتركه فارغاً ليولّد النظام العنوان تلقائياً، وسيُضاف اسم MenuJo عند الحاجة.</span>
              <input
                type="text"
                value={form.seoTitle}
                onChange={(event) => update("seoTitle", event.target.value)}
                maxLength={60}
                lang="ar"
                dir="rtl"
                className={fieldClass}
                placeholder="منيو وأسعار المطعم في الأردن"
              />
            </label>
            <label className={labelClass}>
              <span className="flex items-center justify-between gap-3">
                <span>وصف مخصص لمحركات البحث (SEO Description)</span>
                <span className="text-xs text-slate-400">{form.seoDescription.length}/160</span>
              </span>
              <span className="mt-1 block text-xs leading-5 text-slate-400">اتركه فارغاً ليولّد النظام الوصف تلقائياً من معلومات المطعم.</span>
              <textarea
                value={form.seoDescription}
                onChange={(event) => update("seoDescription", event.target.value)}
                maxLength={160}
                lang="ar"
                dir="rtl"
                rows={3}
                className={fieldClass}
                placeholder="تصفح المنيو والأسعار ومعلومات المطعم على MenuJo."
              />
            </label>
            <div className="overflow-hidden rounded-xl border border-slate-700 bg-white p-4 text-slate-700" dir="rtl">
              <p className="mb-3 text-xs font-semibold text-slate-500">معاينة نتيجة البحث من Google</p>
              <p dir="ltr" className="truncate text-sm text-emerald-800">menu-jo.vercel.app › {form.slug || "restaurant"}</p>
              <p className="mt-1 line-clamp-2 text-lg leading-6 text-blue-700">{seoTitlePreview}</p>
              <p className="mt-1 line-clamp-3 text-sm leading-5 text-slate-600">{seoDescriptionPreview}</p>
            </div>
          </div>
        </details>

        <details className="group rounded-3xl border border-white/10 bg-slate-800/70 p-5 shadow-lg shadow-black/10 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-cyan-400/10 text-cyan-200">٢</span>الاتصال وساعات العمل</h2>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-none stroke-cyan-200 transition-transform group-open:rotate-180" strokeWidth="1.8">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="mt-5 space-y-3">
            {phones.map((phone, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="flex-1">
                  <Field label={`رقم الهاتف ${index + 1}`} value={phone} onChange={(value) => setPhones((current) => current.map((item, i) => i === index ? value : item))} dir="ltr" language="en" />
                </div>
                {phones.length > 1 && (
                  <button type="button" onClick={() => setPhones((current) => current.filter((_, i) => i !== index))} className="rounded-xl border border-white/10 px-4 py-3 text-sm">حذف</button>
                )}
              </div>
            ))}
            <button type="button" onClick={() => setPhones((current) => [...current, ""])} className="text-sm font-bold text-amber-400">+ إضافة رقم هاتف</button>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="واتساب الطلبات المباشر" value={form.whatsapp} onChange={(v) => update("whatsapp", v)} dir="ltr" language="en" />
            <label className="flex items-center gap-3 self-end rounded-xl bg-slate-900 px-4 py-4 text-sm">
              <input type="checkbox" checked={isOpenNow} onChange={(event) => setIsOpenNow(event.target.checked)} className="h-4 w-4 accent-amber-400" />
              المطعم مفتوح الآن
            </label>
          </div>
          <h3 className="mt-6 font-bold">ساعات العمل اليومية</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {weekdays.map(([day, label]) => (
              <div key={day} className="flex items-center gap-3 rounded-xl bg-slate-900 px-4 py-3">
                <span className="w-16 shrink-0 text-sm">{label}</span>
                <input
                  type="time"
                  aria-label={`${label} - من`}
                  value={hours[day]?.open ?? ""}
                  onChange={(event) => setHours((current) => ({ ...current, [day]: { open: event.target.value, close: current[day]?.close ?? "" } }))}
                  className="min-w-0 flex-1 rounded-lg bg-slate-800 px-2 py-2 text-sm"
                />
                <span className="text-slate-500">-</span>
                <input
                  type="time"
                  aria-label={`${label} - إلى`}
                  value={hours[day]?.close ?? ""}
                  onChange={(event) => setHours((current) => ({ ...current, [day]: { open: current[day]?.open ?? "", close: event.target.value } }))}
                  className="min-w-0 flex-1 rounded-lg bg-slate-800 px-2 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        </details>

        <details className="group rounded-3xl border border-white/10 bg-slate-800/70 p-5 shadow-lg shadow-black/10 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-400/10 text-violet-200">٣</span>الفروع والمواقع</h2>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-none stroke-violet-200 transition-transform group-open:rotate-180" strokeWidth="1.8">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="mt-5">
            <div className="flex justify-end">
              <button type="button" onClick={() => setBranches((current) => [...current, blankBranch()])} className="rounded-xl border border-violet-400/40 px-4 py-2 text-sm font-bold text-violet-200">+ إضافة فرع</button>
            </div>
            <div className="mt-5 space-y-4">
            {branches.map((branch, branchIndex) => (
              <fieldset key={branchIndex} className="rounded-xl border border-white/10 p-4">
                <legend className="px-2 font-bold">فرع {branchIndex + 1}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="اسم الفرع بالعربي" value={branch.branchName} onChange={(v) => updateBranch(branchIndex, "branchName", v)} required />
                  <Field label="اسم الفرع بالإنجليزي" value={branch.branchNameEn} onChange={(v) => updateBranch(branchIndex, "branchNameEn", v)} language="en" />
                  <label className={labelClass}>
                    المدينة
                    <select
                      value={branch.cityId}
                      onChange={(event) => {
                        const cityId = event.target.value;
                        setBranches((current) => current.map((item, i) => i === branchIndex ? { ...item, cityId, areaId: "" } : item));
                      }}
                      className={fieldClass}
                      required
                    >
                      <option value="">اختر المدينة</option>
                      {cities.map((city) => <option key={city.id} value={city.id}>{city.name_ar}</option>)}
                    </select>
                  </label>
                  <label className={labelClass}>
                    المنطقة
                    <select
                      value={branch.areaId}
                      onChange={(event) => updateBranch(branchIndex, "areaId", event.target.value)}
                      className={fieldClass}
                      required
                    >
                      <option value="">اختر المنطقة</option>
                      {areas.filter((area) => area.city_id === branch.cityId).map((area) => <option key={area.id} value={area.id}>{area.name_ar}</option>)}
                    </select>
                  </label>
                  <Field label="عنوان الفرع بالعربي" value={branch.address} onChange={(v) => updateBranch(branchIndex, "address", v)} required />
                  <Field label="عنوان الفرع بالإنجليزي" value={branch.addressEn} onChange={(v) => updateBranch(branchIndex, "addressEn", v)} language="en" />
                  <Field label="خط العرض" value={branch.latitude} onChange={(v) => updateBranch(branchIndex, "latitude", v)} type="number" step="any" dir="ltr" language="en" />
                  <Field label="خط الطول" value={branch.longitude} onChange={(v) => updateBranch(branchIndex, "longitude", v)} type="number" step="any" dir="ltr" language="en" />
                  <Field label="رابط خرائط Google" value={branch.googleMapsUrl} onChange={(v) => updateBranch(branchIndex, "googleMapsUrl", v)} type="url" dir="ltr" language="en" />
                  <Field label="هاتف الفرع" value={branch.phone} onChange={(v) => updateBranch(branchIndex, "phone", v)} dir="ltr" language="en" />
                  <Field label="واتساب الفرع" value={branch.whatsapp} onChange={(v) => updateBranch(branchIndex, "whatsapp", v)} dir="ltr" language="en" />
                  <label className="flex items-center gap-3 self-end rounded-xl bg-slate-900 px-4 py-4 text-sm">
                    <input type="checkbox" checked={branch.isOpen} onChange={(event) => updateBranch(branchIndex, "isOpen", event.target.checked)} className="h-4 w-4 accent-amber-400" />
                    الفرع مفتوح
                  </label>
                </div>
                {branches.length > 1 && <button type="button" onClick={() => setBranches((current) => current.filter((_, i) => i !== branchIndex))} className="mt-4 text-sm text-red-300">حذف الفرع</button>}
              </fieldset>
            ))}
            </div>
          </div>
        </details>

        <details className="group rounded-3xl border border-white/10 bg-slate-800/70 p-5 shadow-lg shadow-black/10 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
            <h2 className="flex items-center gap-3 text-xl font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-400/10 text-emerald-200">٤</span>أقسام وأصناف المنيو</h2>
            <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 fill-none stroke-emerald-200 transition-transform group-open:rotate-180" strokeWidth="1.8">
              <path d="m5 7.5 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-400">الأسعار بالدينار الأردني (JOD).</p>
              <button type="button" onClick={addCategory} className="rounded-xl border border-amber-400/40 px-4 py-2 text-sm font-bold text-amber-300">+ إضافة قسم</button>
            </div>
            <div className="mt-5 space-y-5">
            {categories.map((category, categoryIndex) => (
              <details
                key={categoryIndex}
                open={openCategories.has(categoryIndex)}
                onToggle={(event) => {
                  const isOpen = event.currentTarget.open;
                  setOpenCategories((current) => {
                    const next = new Set(current);
                    if (isOpen) next.add(categoryIndex);
                    else next.delete(categoryIndex);
                    return next;
                  });
                }}
                className="rounded-xl border border-white/10 bg-slate-900/35 p-4"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg text-sm font-bold marker:hidden">
                  <span className="min-w-0 truncate">{category.name || category.nameEn || `قسم ${categoryIndex + 1}`}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs font-medium text-slate-400">
                    {category.items.length} أصناف
                    <span aria-hidden="true" className="text-amber-300">⌄</span>
                  </span>
                </summary>
                <div className="mt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="اسم القسم بالعربي" value={category.name} onChange={(v) => updateCategory(categoryIndex, "name", v)} required />
                    <Field label="اسم القسم بالإنجليزي" value={category.nameEn} onChange={(v) => updateCategory(categoryIndex, "nameEn", v)} language="en" />
                  </div>
                  <div className="mt-4 space-y-3">
                    {category.items.map((item, itemIndex) => {
                      const itemKey = `${categoryIndex}:${itemIndex}`;
                      return (
                        <details
                          key={itemIndex}
                          open={openItems.has(itemKey)}
                          onToggle={(event) => {
                            const isOpen = event.currentTarget.open;
                            setOpenItems((current) => {
                              const next = new Set(current);
                              if (isOpen) next.add(itemKey);
                              else next.delete(itemKey);
                              return next;
                            });
                          }}
                          className="rounded-xl border border-white/[0.08] bg-slate-900/80 p-4"
                        >
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 marker:hidden">
                            <span className="min-w-0 truncate font-bold">{item.name || item.nameEn || `صنف ${itemIndex + 1}`}</span>
                            <span className="flex shrink-0 items-center gap-2 text-xs text-slate-400">
                              {item.price ? `${item.price} د.أ` : "بيانات الصنف"}
                              <span aria-hidden="true" className="text-amber-300">⌄</span>
                            </span>
                          </summary>
                          <div className="mt-4">
                            {category.items.length > 1 && (
                              <div className="mb-3 flex justify-end">
                                <button type="button" onClick={() => removeItem(categoryIndex, itemIndex)} className="text-sm text-red-300">حذف الصنف</button>
                              </div>
                            )}
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="اسم الصنف بالعربي" value={item.name} onChange={(v) => updateItem(categoryIndex, itemIndex, "name", v)} required />
                              <Field label="اسم الصنف بالإنجليزي" value={item.nameEn} onChange={(v) => updateItem(categoryIndex, itemIndex, "nameEn", v)} language="en" />
                              <Field label="السعر (JOD)" value={item.price} onChange={(v) => updateItem(categoryIndex, itemIndex, "price", v)} type="number" step="0.01" min="0" required dir="ltr" language="en" />
                              <label className={labelClass}>
                                نوع الوجبة الموحد
                                <select
                                  value={item.mealType}
                                  onChange={(event) => updateItem(categoryIndex, itemIndex, "mealType", event.target.value)}
                                  className={fieldClass}
                                >
                                  {mealTypes.map((mealType) => (
                                    <option key={mealType} value={mealType}>{mealType}</option>
                                  ))}
                                </select>
                              </label>
                              <ImageUpload
                                label="صورة الصنف"
                                value={item.image}
                                onChange={(v) => updateItem(categoryIndex, itemIndex, "image", v)}
                                onUploadingChange={(uploading) => setUploadingImages((count) => count + (uploading ? 1 : -1))}
                              />
                              <Field label="وسوم، افصل بينها بفاصلة" value={item.tags} onChange={(v) => updateItem(categoryIndex, itemIndex, "tags", v)} placeholder="حار، الأكثر طلباً" />
                              <div className="sm:col-span-2">
                                <label htmlFor={`item-description-${categoryIndex}-${itemIndex}`} className={labelClass}>وصف الصنف بالعربي</label>
                                <textarea
                                  id={`item-description-${categoryIndex}-${itemIndex}`}
                                  value={item.description}
                                  onChange={(event) => updateItem(categoryIndex, itemIndex, "description", event.target.value)}
                                  lang="ar"
                                  dir="rtl"
                                  rows={2}
                                  className={fieldClass}
                                />
                                <label htmlFor={`item-description-en-${categoryIndex}-${itemIndex}`} className={`${labelClass} mt-4`}>وصف الصنف بالإنجليزي</label>
                                <textarea
                                  id={`item-description-en-${categoryIndex}-${itemIndex}`}
                                  value={item.descriptionEn}
                                  onChange={(event) => updateItem(categoryIndex, itemIndex, "descriptionEn", event.target.value)}
                                  lang="en"
                                  dir="ltr"
                                  rows={2}
                                  className={fieldClass}
                                />
                              </div>
                            </div>
                          </div>
                        </details>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" onClick={() => addItem(categoryIndex)} className="text-sm font-bold text-amber-400">+ إضافة صنف</button>
                    {categories.length > 1 && <button type="button" onClick={() => removeCategory(categoryIndex)} className="text-sm text-red-300">حذف القسم</button>}
                  </div>
                </div>
              </details>
            ))}
            </div>
          </div>
        </details>

        {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-950/40 p-4 text-sm text-red-200">{error}</p>}
        {message && <p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-950/40 p-4 text-sm text-emerald-200">{message}</p>}
      </form>

      {showUnsavedDialog && (
        <div className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-changes-title"
            aria-describedby="unsaved-changes-description"
            className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-800 p-6 shadow-2xl"
          >
            <h2 id="unsaved-changes-title" className="text-xl font-bold text-white">تغييراتك لم تُحفظ</h2>
            <p id="unsaved-changes-description" className="mt-3 text-sm leading-7 text-slate-300">
              هل تريد حفظ التعديلات قبل المغادرة؟ يمكنك أيضاً المتابعة في التعديل أو المغادرة دون حفظ.
            </p>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-950/50 p-3 text-sm text-red-200">{error}</p>}
            <div className="mt-6 grid gap-2">
              <button
                type="button"
                onClick={() => void saveAndLeave()}
                disabled={loading || loadingRestaurant || uploadingImages > 0}
                className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 disabled:cursor-wait disabled:opacity-60"
              >
                {loading ? "جارٍ حفظ التعديلات..." : "حفظ ومغادرة"}
              </button>
              <button
                type="button"
                onClick={continueEditing}
                disabled={loading}
                className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/[0.05] disabled:opacity-60"
              >
                متابعة التعديل
              </button>
              <button
                type="button"
                onClick={leaveWithoutSaving}
                disabled={loading}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-red-300 hover:bg-red-400/10 disabled:opacity-60"
              >
                مغادرة دون حفظ
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function ImageUpload({
  label,
  helperText,
  value,
  onChange,
  onUploadingChange,
}: {
  label: string;
  helperText?: string;
  value: string;
  onChange: (value: string) => void;
  onUploadingChange: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setUploaded(false);
    if (file.size > 5 * 1024 * 1024) {
      setError("حجم الصورة يتجاوز الحد المسموح وهو 5 ميغابايت.");
      return;
    }
    if (!["image/avif", "image/gif", "image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("صيغة الصورة غير مدعومة. استخدم PNG أو JPG أو WEBP أو GIF أو AVIF.");
      return;
    }

    setUploading(true);
    onUploadingChange(true);

    try {
      const body = new FormData();
      body.append("file", file);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 40_000);
      try {
        const response = await fetch("/api/admin/restaurant-images", {
          method: "POST",
          body,
          signal: controller.signal,
        });
        const result = await response.json() as { url?: string; error?: string };
        if (!response.ok || !result.url) {
          throw new Error(result.error ?? "تعذر رفع الصورة.");
        }
        onChange(result.url);
        setUploaded(true);
      } finally {
        clearTimeout(timeout);
      }
    } catch (requestError) {
      setError(
        requestError instanceof DOMException && requestError.name === "AbortError"
          ? "انتهت مهلة رفع الصورة. تحقق من اتصال الإنترنت وإعدادات تخزين الصور ثم حاول مجدداً."
          : requestError instanceof Error ? requestError.message : "تعذر رفع الصورة.",
      );
    } finally {
      setUploading(false);
      onUploadingChange(false);
    }
  }

  return (
    <div className={labelClass}>
      {label}
      {helperText && <p className="text-xs font-normal text-slate-400">{helperText}</p>}
      <input
        type="url"
        lang="en"
        value={value}
        onChange={(event) => {
          setUploaded(false);
          onChange(event.target.value);
        }}
        placeholder="رابط الصورة أو ارفعها من جهازك"
        dir="ltr"
        className={fieldClass}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center rounded-xl border border-amber-400/40 px-4 py-2 text-sm font-bold text-amber-300 hover:bg-amber-950/30">
          {uploading ? "جارٍ رفع الصورة..." : uploaded ? "تم رفع الصورة ✓" : "اختيار صورة من الجهاز"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            disabled={uploading}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.currentTarget.value = "";
            }}
            className="sr-only"
          />
        </label>
        {value && (
          <img
            src={value}
            alt={`معاينة ${label}`}
            decoding="async"
            className="h-16 w-16 rounded-xl border border-white/10 bg-slate-900 object-cover"
          />
        )}
        {uploaded && (
          <span role="status" className="text-xs text-emerald-300">
            تم رفع الصورة. احفظ بيانات المطعم لتطبيق التغيير.
          </span>
        )}
        {uploading && <span role="status" className="text-xs text-slate-400">يتم رفع الصورة...</span>}
      </div>
      <p className="mt-2 text-xs font-normal text-slate-400">الصيغ المدعومة PNG وJPG وWEBP وGIF وAVIF، بحد أقصى 5 ميغابايت.</p>
      {error && <p role="alert" className="mt-2 text-xs font-normal text-red-300">{error}</p>}
    </div>
  );
}
