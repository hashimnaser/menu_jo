import AdminGate from "../AdminGate";
import AdminAnalytics from "./AdminAnalytics";
import { getLocale } from "@/lib/i18n";

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: locale === "ar" ? "قراءات التفاعل | MenU" : "Interaction analytics | MenU" };
}

export default async function AdminAnalyticsPage() {
  const locale = await getLocale();
  return (
    <AdminGate>
      <AdminAnalytics locale={locale} />
    </AdminGate>
  );
}
