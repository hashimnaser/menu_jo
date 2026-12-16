import AdminGate from "../AdminGate";
import AdminAnalytics from "./AdminAnalytics";
import { getLocale } from "@/lib/i18n";

function getTodayInAmman() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Amman",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: locale === "ar" ? "قراءات التفاعل | MenU" : "Interaction analytics | MenU" };
}

export default async function AdminAnalyticsPage() {
  const locale = await getLocale();
  return (
    <AdminGate>
      <AdminAnalytics locale={locale} today={getTodayInAmman()} />
    </AdminGate>
  );
}
