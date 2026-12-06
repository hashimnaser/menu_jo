"use client";

import { useEffect } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import type { Restaurant } from "@/lib/data";
import { getRestaurantMapUrl } from "@/lib/google-maps";
import type { Locale } from "@/lib/i18n";

const irbidCenter: [number, number] = [32.5578, 35.8646];

const restaurantIcon = L.divIcon({
  className: "restaurant-map-marker",
  html: "<span></span>",
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -36],
});

const userLocationIcon = L.divIcon({
  className: "user-location-marker",
  html: "<span></span>",
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

type UserLocation = { latitude: number; longitude: number };

function hasCoordinates(
  restaurant: Restaurant,
): restaurant is Restaurant & { latitude: number; longitude: number } {
  return (
    typeof restaurant.latitude === "number" &&
    Number.isFinite(restaurant.latitude) &&
    Math.abs(restaurant.latitude) <= 90 &&
    typeof restaurant.longitude === "number" &&
    Number.isFinite(restaurant.longitude) &&
    Math.abs(restaurant.longitude) <= 180
  );
}

function MapViewport({ restaurants, userLocation }: { restaurants: Restaurant[]; userLocation: UserLocation }) {
  const map = useMap();

  useEffect(() => {
    const points: L.LatLngExpression[] = [
      [userLocation.latitude, userLocation.longitude],
      ...restaurants.filter(hasCoordinates).map((restaurant) => [restaurant.latitude, restaurant.longitude] as L.LatLngTuple),
    ];

    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 13, animate: true });
  }, [map, restaurants, userLocation.latitude, userLocation.longitude]);

  return null;
}

function RecenterMapControl({
  locale,
  userLocation,
  locationLoading,
  onRequestLocation,
}: {
  locale: Locale;
  userLocation: UserLocation | null;
  locationLoading: boolean;
  onRequestLocation: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    const control = new L.Control({ position: "topright" });
    const handleClick = (event: Event) => {
      event.preventDefault();
      if (userLocation) {
        map.flyTo([userLocation.latitude, userLocation.longitude], 14, { animate: true });
      } else {
        onRequestLocation();
      }
    };

    control.onAdd = () => {
      const container = L.DomUtil.create("div", "leaflet-bar user-map-recenter-control");
      const button = L.DomUtil.create("button", "", container);
      button.type = "button";
      button.textContent = locale === "ar" ? "موقعي" : "My location";
      button.disabled = locationLoading;
      button.setAttribute(
        "aria-label",
        userLocation
          ? locale === "ar" ? "العودة إلى موقعي على الخريطة" : "Return to my location on the map"
          : locale === "ar" ? "تحديد موقعي على الخريطة" : "Find my location on the map",
      );
      L.DomEvent.disableClickPropagation(container);
      L.DomEvent.on(button, "click", handleClick);
      return container;
    };

    control.addTo(map);
    return () => {
      control.remove();
    };
  }, [locale, locationLoading, map, onRequestLocation, userLocation]);

  return null;
}

export default function RestaurantMap({
  restaurants,
  locale,
  userLocation,
  locationLoading,
  onRequestLocation,
}: {
  restaurants: Restaurant[];
  locale: Locale;
  userLocation: UserLocation | null;
  locationLoading: boolean;
  onRequestLocation: () => void;
}) {
  const restaurantsWithCoordinates = restaurants.filter(hasCoordinates);

  return (
    <MapContainer
      center={irbidCenter}
      zoom={13}
      scrollWheelZoom={false}
      className="h-[380px] w-full rounded-3xl sm:h-[460px]"
      aria-label={userLocation
        ? locale === "ar" ? "خريطة المطاعم وموقعك الحالي" : "Restaurant map and your current location"
        : locale === "ar" ? "خريطة المطاعم في إربد" : "Restaurant map in Irbid"}
    >
      {userLocation && <MapViewport restaurants={restaurants} userLocation={userLocation} />}
      <RecenterMapControl
        locale={locale}
        userLocation={userLocation}
        locationLoading={locationLoading}
        onRequestLocation={onRequestLocation}
      />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {restaurantsWithCoordinates.map((restaurant) => {
        const mapUrl = getRestaurantMapUrl(restaurant);

        return (
          <Marker
            key={restaurant.slug}
            position={[restaurant.latitude, restaurant.longitude]}
            icon={restaurantIcon}
          >
            <Popup>
              <div dir={locale === "ar" ? "rtl" : "ltr"} className={`min-w-36 ${locale === "ar" ? "text-right" : "text-left"}`}>
                <strong className="block text-base text-slate-900">{restaurant.name}</strong>
                <span className="mt-1 block text-sm text-slate-600">
                  {restaurant.city || "Irbid"}
                </span>
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block font-semibold text-amber-700 hover:underline"
                  >
                    {locale === "ar" ? "افتح الموقع على خرائط Google" : "Open in Google Maps"}
                  </a>
                )}
                <Link
                  href={`/${encodeURIComponent(restaurant.slug)}`}
                  className="mt-2 inline-block font-semibold text-amber-700 hover:underline"
                >
                  {locale === "ar" ? "عرض المنيو" : "View menu"}
                </Link>
              </div>
            </Popup>
          </Marker>
        );
      })}
      {userLocation && (
        <Marker
          position={[userLocation.latitude, userLocation.longitude]}
          icon={userLocationIcon}
        >
          <Popup>
            <span dir={locale === "ar" ? "rtl" : "ltr"} className="font-semibold">
              {locale === "ar" ? "موقعك الحالي" : "Your current location"}
            </span>
          </Popup>
        </Marker>
      )}
    </MapContainer>
  );
}
