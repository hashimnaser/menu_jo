"use client";

import { useLayoutEffect } from "react";

export default function RestaurantScrollReset({ slug }: { slug: string }) {
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [slug]);

  return null;
}
