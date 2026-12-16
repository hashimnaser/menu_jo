export function isSupabaseStorageImage(source: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return false;

  try {
    const baseUrl = new URL(supabaseUrl);
    const imageUrl = new URL(source, baseUrl);
    return imageUrl.protocol === "https:" &&
      imageUrl.origin === baseUrl.origin &&
      imageUrl.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}
