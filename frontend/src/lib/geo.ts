const EARTH_RADIUS_KM = 6371;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in km (haversine). */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type LocationFailure = "denied" | "unavailable";

export class LocationError extends Error {
  readonly reason: LocationFailure;
  constructor(reason: LocationFailure) {
    super(reason === "denied" ? "Location permission refused." : "Location is not available.");
    this.reason = reason;
  }
}

const DENIED_KEY = "flightshare-location-denied";

export function locationWasDenied(): boolean {
  try {
    return sessionStorage.getItem(DENIED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Reads the device position once. Used for one request only and never stored (NFR7). */
export function getPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new LocationError("unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          // Remember the refusal for this tab so the app does not prompt again (see "States", mockups.md).
          try {
            sessionStorage.setItem(DENIED_KEY, "1");
          } catch {
            /* storage may be blocked */
          }
          reject(new LocationError("denied"));
        } else {
          reject(new LocationError("unavailable"));
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  });
}
