/** @type {import('next').NextConfig} */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

export default {
  reactStrictMode: true,
  images: {
    remotePatterns: [{
      protocol: supabaseUrl?.protocol.slice(0, -1) ?? "https",
      hostname: supabaseUrl?.hostname ?? "**.supabase.co",
      pathname: "/storage/v1/object/public/**",
    }],
  },
};
