const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://menu-jo.vercel.app";

export const siteUrl = new URL(configuredSiteUrl).origin;
export const metadataBase = new URL(siteUrl);
