"use client";

import { useEffect, useState } from "react";
import AdminRestaurantList from "./AdminRestaurantList";
import RestaurantEditor from "./RestaurantEditor";

type RestaurantSummary = {
  id: string;
  name: string;
  name_en: string | null;
  slug: string;
  is_published: boolean;
};

export default function AdminRestaurantManagement() {
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantSummary | null>(null);
  const [listVersion, setListVersion] = useState(0);

  useEffect(() => {
    if (!selectedRestaurant) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedRestaurant]);

  function finishEditing() {
    setSelectedRestaurant(null);
    setListVersion((version) => version + 1);
  }

  return (
    <>
      <AdminRestaurantList key={listVersion} onEdit={setSelectedRestaurant} />
      {selectedRestaurant && (
        <div className="fixed inset-0 z-[1000] overflow-hidden bg-slate-950/80 p-2 backdrop-blur-sm sm:p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="restaurant-editor-title"
            className="admin-editor-scroll mx-auto max-h-[calc(100dvh-1rem)] w-full max-w-6xl overflow-y-auto rounded-3xl border border-white/10 bg-slate-950 shadow-2xl sm:max-h-[calc(100dvh-2rem)]"
          >
            <RestaurantEditor
              key={selectedRestaurant.id}
              restaurantId={selectedRestaurant.id}
              onCancel={() => setSelectedRestaurant(null)}
              onSaved={finishEditing}
            />
          </section>
        </div>
      )}
    </>
  );
}
