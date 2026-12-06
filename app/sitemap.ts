import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/seo";

const pageSize = 1000;

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createClient();
  const entries: MetadataRoute.Sitemap = [{ url: `${siteUrl}/` }];

  for (let from = 0; ; from += pageSize) {
    const { data: restaurants, error } = await supabase
      .from("restaurants")
      .select("slug,created_at,updated_at")
      .order("slug")
      .range(from, from + pageSize - 1);

    if (error?.code === "42703" && /updated_at/.test(error.message)) {
      const fallbackResult = await supabase
        .from("restaurants")
        .select("slug,created_at")
        .order("slug")
        .range(from, from + pageSize - 1);

      if (fallbackResult.error) {
        throw new Error(`Could not load restaurants for sitemap from Supabase: ${fallbackResult.error.message}`);
      }

      entries.push(
        ...(fallbackResult.data ?? []).map(({ slug, created_at }) => ({
          url: new URL(`/${encodeURIComponent(slug)}`, siteUrl).toString(),
          lastModified: new Date(created_at),
        })),
      );

      if (!fallbackResult.data || fallbackResult.data.length < pageSize) break;
      continue;
    }

    if (error) {
      throw new Error(`Could not load restaurants for sitemap from Supabase: ${error.message}`);
    }

    entries.push(
      ...(restaurants ?? []).map(({ slug, created_at, updated_at }) => ({
        url: new URL(`/${encodeURIComponent(slug)}`, siteUrl).toString(),
        lastModified: new Date(updated_at || created_at),
      })),
    );

    if (!restaurants || restaurants.length < pageSize) break;
  }

  return entries;
}
