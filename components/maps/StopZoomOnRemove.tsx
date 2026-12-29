"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";

/**
 * Leaflet 1.9 leaves a zoom animation's 250ms timer running after the map is
 * removed, and its callback then throws on the missing `_leaflet_pos`. Clearing
 * the private flag makes that callback return early.
 */
export default function StopZoomOnRemove() {
  const map = useMap();
  useEffect(() => {
    // MapContainer removes the map before this child's cleanup runs, so the
    // listener is left on: it goes away with the map.
    map.on("unload", () => {
      (map as unknown as { _animatingZoom: boolean })._animatingZoom = false;
    });
  }, [map]);
  return null;
}
