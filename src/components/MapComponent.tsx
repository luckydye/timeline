import React, { useCallback, useEffect, useRef, useState } from "react";
import type mapboxgl from "mapbox-gl";
import mapboxglLibrary from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { filterLocationDataForMap } from "../hooks/useLocationData";
import {
  MAP_CONFIG,
  createPathGeoJSON,
  convertToMapboxCoordinates,
  calculateBounds,
} from "../utils/mapUtils";
import type { LocationPoint } from "../hooks/useLocationData";

interface MapComponentProps {
  locationData: LocationPoint[];
  className?: string;
}

/**
 * Map component that displays location data using Mapbox GL JS
 * Handles map initialization, data visualization, and cleanup
 *
 * Note: This component requires a Mapbox access token to be set.
 * Set VITE_MAPBOX_ACCESS_TOKEN in your environment variables.
 */
export const MapComponent: React.FC<MapComponentProps> = ({
  locationData,
  className = "w-full h-full",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  const appPathSource = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (map.getSource("path")) return;

    // Add a source for the path data
    map.addSource("path", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
    console.log("MapComponent: Added path source");

    // Add a layer to display the path
    map.addLayer({
      id: "path-layer",
      type: "line",
      source: "path",
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": MAP_CONFIG.PATH_STYLE.color,
        "line-width": MAP_CONFIG.PATH_STYLE.width,
        "line-opacity": MAP_CONFIG.PATH_STYLE.opacity,
      },
    });

    console.log(
      "MapComponent: Added path layer with style",
      MAP_CONFIG.PATH_STYLE,
    );
  }, []);

  const updateLocationData = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    try {
      if (locationData.length === 0) {
        console.log("MapComponent: No location data, clearing path");
        // Clear the path if no data
        const source = map.getSource("path") as mapboxgl.GeoJSONSource;
        if (source) {
          source.setData({
            type: "FeatureCollection",
            features: [],
          });
        }
        return;
      }

      // Filter data for better visualization
      const filteredData = filterLocationDataForMap(locationData);
      console.log("MapComponent: Filtered data", {
        originalLength: locationData.length,
        filteredLength: filteredData.length,
        firstPoint: filteredData[0],
        lastPoint: filteredData[filteredData.length - 1],
      });

      if (filteredData.length === 0) {
        console.log("MapComponent: No data after filtering");
        return;
      }

      // Convert coordinates to Mapbox format [longitude, latitude]
      const coordinates = convertToMapboxCoordinates(filteredData);
      console.log("MapComponent: Converted coordinates", {
        coordinatesLength: coordinates.length,
        firstCoord: coordinates[0],
        lastCoord: coordinates[coordinates.length - 1],
      });

      // Create GeoJSON for the path
      const pathGeoJSON = createPathGeoJSON(coordinates);
      console.log("MapComponent: Created path GeoJSON", pathGeoJSON);

      // Update the source with new data
      if (!map.getSource("path")) {
        appPathSource();
      }

      const source = map.getSource("path") as mapboxgl.GeoJSONSource;

      console.log("MapComponent: Source exists", !!source);

      const geoJSONData = {
        type: "FeatureCollection" as const,
        features: [pathGeoJSON],
      };
      console.log("MapComponent: Setting GeoJSON data", geoJSONData);
      source.setData(geoJSONData);

      // Fit the map to show all data points
      const bounds = calculateBounds(coordinates);
      console.log("MapComponent: Calculated bounds", bounds);

      map.fitBounds(bounds, {
        padding: MAP_CONFIG.FIT_BOUNDS_PADDING,
        duration: MAP_CONFIG.ANIMATION_DURATION,
      });

      console.log("MapComponent: Path updated successfully");
    } catch (error) {
      console.error("Failed to update map with location data:", error);
    }
  }, [appPathSource, locationData]);

  // Initialize map on component mount
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Check for Mapbox access token
    const accessToken =
      import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ||
      "pk.eyJ1IjoibHVja3lkeWUiLCJhIjoiY21lenM4em1yMHAwczJscjF0eDA1ODB1ayJ9.bx7zYl1if-gzkmic9ZmEpg";
    console.log("MapComponent: Access token exists:", !!accessToken);

    if (!accessToken) {
      const errorMsg =
        "Mapbox access token not found. Please set VITE_MAPBOX_ACCESS_TOKEN in your environment variables.";
      console.error(errorMsg);
      return;
    }

    try {
      // Set the access token
      mapboxglLibrary.accessToken = accessToken;
      console.log("MapComponent: Set Mapbox access token");

      // Initialize the map
      const map = new mapboxglLibrary.Map({
        container: mapContainerRef.current,
        style: MAP_CONFIG.STYLE_URL,
        center: MAP_CONFIG.DEFAULT_CENTER,
        zoom: MAP_CONFIG.DEFAULT_ZOOM,
        antialias: true, // Enable antialiasing for smoother rendering
      });

      // Add navigation controls
      map.addControl(new mapboxglLibrary.NavigationControl(), "top-right");

      // Wait for map to load before adding sources and layers
      map.on("load", () => {
        // Store map reference
        mapRef.current = map;

        console.log("MapComponent: Map loaded, adding source and layer");
        updateLocationData();
      });

      // Handle map errors
      map.on("error", (e) => {
        console.error("Mapbox error:", e);
      });
    } catch (error) {
      console.error("Failed to initialize map:", error);
    }
  }, [updateLocationData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (error) {
          console.error("Error cleaning up map:", error);
        }
        mapRef.current = null;
      }
    };
  }, []);

  return <div ref={mapContainerRef} className={className} />;
};
