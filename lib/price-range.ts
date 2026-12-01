import type { Category } from "@/lib/data";
import type { Locale } from "@/lib/i18n";

export type PriceRange = { minimum: number; maximum: number };

const excludedMealTypes = new Set(["مشروبات", "مقبلات", "drinks", "beverages", "appetizers"]);
const familySizedItem = /عائلي|عائلية|سدر|سفرة|\b(?:family|sharing|tray|platter|bucket)\b/i;
const drinkItem = /مشروب|مياه|ماء|عصير|\b(?:drinks?|beverages?|water|juice|soda)\b/i;
const smallSideItem = /صوص|صلصة|إضافة|اضافة|بطاطا|سلطة|\b(?:sauce|dip|extra|add-on|side|fries|salad)\b/i;
const individualMeal = /وجبة|سندويش|ساندويش|برغر|برجر|\b(?:meal|combo|sandwich|burger)\b/i;
const excludedCategory = /مشروبات|مقبلات|إضافات|اضافات|صوص|صلصة|عائلي|عائلية|سدر|سفرة|\b(?:drinks?|beverages?|appetizers?|extras?|sides?|family|sharing|tray|platter)\b/i;

export function getPriceRange(
  categories: Category[],
  manualMinimum?: number | null,
  manualMaximum?: number | null,
): PriceRange | null {
  if (
    typeof manualMinimum === "number" &&
    Number.isFinite(manualMinimum) &&
    manualMinimum > 0 &&
    typeof manualMaximum === "number" &&
    Number.isFinite(manualMaximum) &&
    manualMaximum >= manualMinimum
  ) {
    return { minimum: manualMinimum, maximum: manualMaximum };
  }

  const prices: number[] = [];

  for (const category of categories) {
    const categoryName = `${category.title} ${category.titleEn ?? ""}`;
    if (excludedCategory.test(categoryName)) continue;

    for (const item of category.items) {
      if (!Number.isFinite(item.price) || item.price <= 0) continue;

      const name = `${item.name} ${item.nameEn ?? ""}`;
      const mealType = item.mealType?.trim().toLowerCase() ?? "";
      if (
        excludedMealTypes.has(mealType) ||
        familySizedItem.test(name) ||
        drinkItem.test(name) ||
        (smallSideItem.test(name) && !individualMeal.test(name))
      ) {
        continue;
      }

      prices.push(item.price);
    }
  }

  if (prices.length === 0) return null;

  return {
    minimum: Math.min(...prices),
    maximum: Math.max(...prices),
  };
}

export function formatPriceRange(range: PriceRange, locale: Locale): string {
  const minimum = Math.max(1, Math.ceil(range.minimum - 0.5));
  const maximum = Math.max(1, Math.ceil(range.maximum - 0.5));
  const amount = minimum === maximum ? `${minimum}` : `${minimum} – ${maximum}`;

  return locale === "ar" ? `${amount} د.أ` : `JOD ${amount}`;
}
