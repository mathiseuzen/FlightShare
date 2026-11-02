import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Airport } from "../api/types";

interface RouteMapProps {
  from: Airport;
  to: Airport;
}

/** Departure and destination on an OpenStreetMap map (Leaflet, no API key). Loaded on demand. */
export default function RouteMap({ from, to }: RouteMapProps) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false, zoomControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    const a: L.LatLngTuple = [from.latitude, from.longitude];
    const b: L.LatLngTuple = [to.latitude, to.longitude];
    const style = { radius: 8, color: "#0B1F4B", weight: 2, fillColor: "#0057D9", fillOpacity: 1 };
    L.circleMarker(a, style).addTo(map).bindTooltip(from.code, { permanent: true, direction: "top" });
    L.circleMarker(b, style).addTo(map).bindTooltip(to.code, { permanent: true, direction: "top" });
    L.polyline([a, b], { color: "#0057D9", weight: 3, dashArray: "6 8" }).addTo(map);
    map.fitBounds(L.latLngBounds([a, b]), { padding: [40, 40] });

    return () => {
      map.remove();
    };
  }, [from, to]);

  return (
    <div
      ref={el}
      className="route-map"
      role="img"
      aria-label={`Map: ${from.name} (${from.code}) to ${to.name} (${to.code})`}
    />
  );
}
