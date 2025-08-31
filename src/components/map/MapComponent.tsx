import React, { useEffect, useRef } from "react";
import { filterLocationDataForMap } from "../../hooks/useLocationData";
import { MAP_CONFIG } from "../../utils/mapUtils";
import type { LocationPoint } from "../../hooks/useLocationData";
import type { LeafletMap, LeafletLayer } from "../../utils/mapUtils";

// Declare Leaflet global for TypeScript
declare global {
  interface Window {
    L: any;
  }
}

interface MapComponentProps {
  locationData: LocationPoint[];
  className?: string;
}

/**
 * Map component that displays location data using Leaflet
 * Handles map initialization, data visualization, and cleanup
 */
export const MapComponent: React.FC<MapComponentProps> = ({
  locationData,
  className = "w-full h-full",
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markersLayerRef = useRef<LeafletLayer | null>(null);
  const pathLayerRef = useRef<LeafletLayer | null>(null);

  // Initialize map on component mount
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const L = window.L;
    if (!L) {
      console.error("Leaflet library not loaded");
      return;
    }

    try {
      // Initialize the map
      const map = L.map(mapRef.current).setView(
        MAP_CONFIG.DEFAULT_CENTER,
        MAP_CONFIG.DEFAULT_ZOOM,
      );

      // Add tile layer
      L.tileLayer(MAP_CONFIG.TILE_LAYER_URL, {
        attribution: MAP_CONFIG.TILE_LAYER_ATTRIBUTION,
      }).addTo(map);

      // Create layer groups for markers and paths
      const markersLayer = L.layerGroup().addTo(map);
      const pathLayer = L.layerGroup().addTo(map);

      // Store references
      mapInstanceRef.current = map;
      markersLayerRef.current = markersLayer;
      pathLayerRef.current = pathLayer;
    } catch (error) {
      console.error("Failed to initialize map:", error);
    }
  }, []);

  // Update map when location data changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    const pathLayer = pathLayerRef.current;

    if (!map || !markersLayer || !pathLayer || !window.L) return;

    // Clear existing layers
    markersLayer.clearLayers();
    pathLayer.clearLayers();

    if (locationData.length === 0) return;

    try {
      // Filter data for better visualization
      const filteredData = filterLocationDataForMap(locationData);

      if (filteredData.length === 0) return;

      // Create path from coordinates
      const coordinates = filteredData.map((point) => [point.lat, point.lng]);

      const polyline = window.L.polyline(coordinates, MAP_CONFIG.PATH_STYLE);
      pathLayer.addLayer(polyline);

      // Fit map to show all data points
      const bounds = window.L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: MAP_CONFIG.FIT_BOUNDS_PADDING });
    } catch (error) {
      console.error("Failed to update map with location data:", error);
    }
  }, [locationData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (error) {
          console.error("Error cleaning up map:", error);
        }
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
        pathLayerRef.current = null;
      }
    };
  }, []);

  return <div ref={mapRef} className={className} />;
};
