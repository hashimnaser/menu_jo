import { norm } from "@/lib/search";

export const restaurantCategories = [
  {
    id: "shawarma",
    ar: "شاورما",
    en: "Shawarma",
    aliases: ["شاورما", "shawarma"],
  },
  {
    id: "burgers",
    ar: "برجر",
    en: "Burgers",
    aliases: ["برجر", "برغر", "burger"],
  },
  {
    id: "snacks",
    ar: "سناكات",
    en: "Snacks",
    aliases: ["سناك", "سناكات", "وجبات خفيفة", "snack"],
  },
  {
    id: "grills",
    ar: "مشاوي",
    en: "Grills",
    aliases: ["مشاوي", "مشوي", "كباب", "شيش طاووق", "grill"],
  },
  {
    id: "broasted-chicken",
    ar: "بروستد ودجاج",
    en: "Broasted & Chicken",
    aliases: ["بروستد", "دجاج مشوي", "دجاج", "broasted", "broasted chicken", "chicken"],
  },
  {
    id: "oriental-mansaf",
    ar: "أكلات شرقية ومناسف",
    en: "Oriental & Mansaf",
    aliases: ["أكلات شرقية", "منسف", "مناسف", "مقلوبة", "مندي", "كبسة", "mansaf", "oriental"],
  },
  {
    id: "pizza-pastries",
    ar: "بيتزا ومعجنات",
    en: "Pizza & Pastries",
    aliases: ["بيتزا", "معجنات", "فطائر", "مناقيش", "pizza", "pastr"],
  },
  {
    id: "breakfast",
    ar: "فطور",
    en: "Breakfast",
    aliases: ["فطور", "إفطار", "breakfast"],
  },
  {
    id: "desserts",
    ar: "حلويات",
    en: "Desserts",
    aliases: ["حلويات", "حلوى", "كنافة", "كيك", "dessert", "sweets"],
  },
  {
    id: "cafe-drinks",
    ar: "كافيه ومشروبات",
    en: "Cafe & Drinks",
    aliases: ["كافيه", "مقهى", "مشروبات", "قهوة", "عصير", "cafe", "coffee", "drinks"],
  },
] as const;

export type RestaurantCategoryId = (typeof restaurantCategories)[number]["id"];

export type PreservedRestaurantCategory = { ar: string; en: string };

export function getRestaurantCategoryIds(values: readonly (string | null | undefined)[]): RestaurantCategoryId[] {
  const normalizedValues = values.filter((value): value is string => Boolean(value?.trim())).map(norm);
  return restaurantCategories
    .filter((category) =>
      category.aliases.some((alias) =>
        normalizedValues.some((value) =>
          value.includes(norm(alias)) &&
          (category.id !== "broasted-chicken" ||
            (!value.includes(norm("شاورما")) && !value.includes("shawarma"))),
        ),
      ),
    )
    .map((category) => category.id);
}

export function getLocalizedRestaurantCategoryLabels(
  ids: readonly string[],
  locale: "ar" | "en",
): string[] {
  const selectedIds = new Set(ids);
  return restaurantCategories
    .filter((category) => selectedIds.has(category.id))
    .map((category) => category[locale]);
}

export function getUnmappedRestaurantCategories(
  arabicValues: readonly (string | null | undefined)[],
  englishValues: readonly (string | null | undefined)[],
): PreservedRestaurantCategory[] {
  const preserved: PreservedRestaurantCategory[] = [];
  const seen = new Set<string>();

  for (let index = 0; index < Math.max(arabicValues.length, englishValues.length); index += 1) {
    const ar = arabicValues[index]?.trim() ?? "";
    const en = englishValues[index]?.trim() ?? "";
    if (!ar && !en) continue;
    if (getRestaurantCategoryIds([ar, en]).length > 0) continue;

    const key = `${norm(ar)}|${norm(en)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    preserved.push({ ar: ar || en, en: en || ar });
  }

  return preserved;
}
