import type { Locale } from "@/lib/i18n";

type RestaurantSeoContext = {
  locale: Locale;
  name: string;
  branchName?: string;
  location?: string;
  category?: string;
  description?: string;
};

export function ensureMenuJoBrand(title: string): string {
  const cleanedTitle = title.trim();
  return /menujo/i.test(cleanedTitle) ? cleanedTitle : `${cleanedTitle} | MenuJo`;
}

export function generateRestaurantSeoTitle({
  locale,
  name,
  branchName = "",
  location = "",
}: RestaurantSeoContext): string {
  const prefix = locale === "ar" ? "منيو وأسعار " : "Menu and Prices for ";
  const titleLocation = location.split(/\s*-\s*/)[0]?.trim() || branchName.trim();
  const suffix = " | MenuJo";
  const separator = titleLocation ? " - " : "";
  const maxLength = 59;
  const contentBudget = maxLength
    - Array.from(prefix).length
    - Array.from(separator).length
    - Array.from(suffix).length;
  const locationLength = Array.from(titleLocation).length;
  const locationBudget = titleLocation
    ? Math.min(locationLength, Math.floor(contentBudget / 3))
    : 0;
  const nameBudget = contentBudget - locationBudget;
  const truncate = (value: string, budget: number): string => {
    const characters = Array.from(value.trim());
    return characters.length > budget
      ? `${characters.slice(0, Math.max(0, budget - 1)).join("")}…`
      : characters.join("");
  };
  const title = `${prefix}${truncate(name, nameBudget)}${separator}${truncate(titleLocation, locationBudget)}${suffix}`;

  return ensureMenuJoBrand(title);
}

export function generateRestaurantSeoDescription({
  locale,
  name,
  location = "",
  category = "",
  description = "",
}: RestaurantSeoContext): string {
  const sourceDescription = description.trim();
  const locationDetails = location
    .split(/\s*-\s*/)
    .filter((value) => value && !sourceDescription.includes(value));
  const descriptionIntro = sourceDescription
    ? sourceDescription.length > 65
      ? `${sourceDescription.slice(0, 45).replace(/\s+\S*$/, "").trim()}…`
      : sourceDescription.replace(/[.!؟،\s]+$/u, "")
    : locale === "ar" ? `تصفح منيو وأسعار ${name}` : `Browse the menu and prices for ${name}`;
  const descriptionText = locale === "ar"
    ? [
      `${descriptionIntro}.`,
      category && !sourceDescription.includes(category) ? `التصنيف: ${category}.` : "",
      locationDetails.length ? `الموقع: ${locationDetails.join("، ")}.` : "",
      sourceDescription ? "اكتشف الأصناف والأسعار بالدينار الأردني على MenuJo." : "واكتشف الأصناف والأسعار بالدينار الأردني على MenuJo.",
    ].filter(Boolean).join(" ")
    : [
      `${descriptionIntro}.`,
      category && !sourceDescription.includes(category) ? `Cuisine: ${category}.` : "",
      locationDetails.length ? `Location: ${locationDetails.join(", ")}.` : "",
      sourceDescription ? "Explore dishes and prices in Jordanian dinars on MenuJo." : "and explore dishes and prices in Jordanian dinars on MenuJo.",
    ].filter(Boolean).join(" ");

  return descriptionText.length <= 160
    ? descriptionText
    : `${descriptionText.slice(0, 157).replace(/\s+\S*$/, "").trim()}…`;
}

export function resolveRestaurantSeoTitle(customTitle: string | null | undefined, generatedTitle: string): string {
  return ensureMenuJoBrand(customTitle?.trim() || generatedTitle);
}

export function resolveRestaurantSeoDescription(
  customDescription: string | null | undefined,
  generatedDescription: string,
): string {
  return customDescription?.trim() || generatedDescription;
}
