import React, { useCallback, useEffect, useRef, useState } from "react";
import type mapboxgl from "mapbox-gl";
import mapboxglLibrary from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  MAP_CONFIG,
  createPathGeoJSON,
  calculateBounds,
  filterLocationDataForMap,
  createRouteGeoJSON,
} from "../utils/mapUtils";
import type { LocationPoint } from "../hooks/useLocationData";
import type { DetectedRoute } from "../utils/routeUtils";

interface MapComponentProps {
  locationData: LocationPoint[];
  position?: LocationPoint;
  highlightedRoute?: DetectedRoute | null;
  className?: string;
  settings?: any;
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
  position,
  highlightedRoute,
  className = "w-full h-full",
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  const addAvatarSource = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (map.getSource("avatar")) return;

    // Add a source for the avatar position
    map.addSource("avatar", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
    console.log("MapComponent: Added avatar source");

    // Add a layer to display the avatar as a circle
    map.addLayer({
      id: "avatar-layer",
      type: "circle",
      source: "avatar",
      paint: {
        "circle-radius": 8,
        "circle-color": "#007cbf",
        "circle-stroke-width": 3,
        "circle-stroke-color": "#ffffff",
        "circle-opacity": 1,
      },
    });

    console.log("MapComponent: Added avatar layer");
  }, []);

  const updateAvatarPosition = useCallback(() => {
    const map = mapRef.current;
    if (!map || !position) return;

    try {
      // Create GeoJSON for the avatar position
      const avatarGeoJSON = {
        type: "FeatureCollection" as const,
        features: [
          {
            type: "Feature" as const,
            geometry: {
              type: "Point" as const,
              coordinates: [position.lng, position.lat],
            },
            properties: {},
          },
        ],
      };

      // Add source if it doesn't exist
      if (!map.getSource("avatar")) {
        addAvatarSource();
      }

      // Update the avatar source with new position
      const source = map.getSource("avatar") as mapboxgl.GeoJSONSource;
      if (source) {
        source.setData(avatarGeoJSON);
        console.log("MapComponent: Avatar position updated successfully");
      }
    } catch (error) {
      console.error("Failed to update avatar position:", error);
    }
  }, [addAvatarSource, position]);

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

    // Add a border layer (wider line underneath)
    map.addLayer({
      id: "path-border-layer",
      type: "line",
      source: "path",
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#ffffff",
        "line-width": MAP_CONFIG.PATH_STYLE.width + 4, // Border is 4px wider
        "line-opacity": MAP_CONFIG.PATH_STYLE.opacity,
      },
    });

    // Add the main path layer on top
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
        "line-opacity": [
          "case",
          ["!=", ["get", "highlighted"], null],
          0.3, // More subtle when route is highlighted
          MAP_CONFIG.PATH_STYLE.opacity,
        ],
      },
    });

    console.log(
      "MapComponent: Added path layers with border and main style",
      MAP_CONFIG.PATH_STYLE,
    );
  }, []);

  const addHighlightedRouteSource = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (map.getSource("highlighted-route")) return;

    // Add a source for the highlighted route
    map.addSource("highlighted-route", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
    console.log("MapComponent: Added highlighted route source");

    // Add a border layer for the highlighted route (wider line underneath)
    map.addLayer({
      id: "highlighted-route-border-layer",
      type: "line",
      source: "highlighted-route",
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#ffffff",
        "line-width": MAP_CONFIG.HIGHLIGHTED_ROUTE_STYLE.borderWidth,
        "line-opacity": MAP_CONFIG.HIGHLIGHTED_ROUTE_STYLE.borderOpacity,
      },
    });

    // Add the main highlighted route layer on top
    map.addLayer({
      id: "highlighted-route-layer",
      type: "line",
      source: "highlighted-route",
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": ["get", "color"], // Use color from feature properties
        "line-width": MAP_CONFIG.HIGHLIGHTED_ROUTE_STYLE.width,
        "line-opacity": MAP_CONFIG.HIGHLIGHTED_ROUTE_STYLE.opacity,
        "line-blur": MAP_CONFIG.HIGHLIGHTED_ROUTE_STYLE.blur,
      },
    });

    // Add source for route markers (start/end points)
    map.addSource("route-markers", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });

    // Add layer for start marker
    map.addLayer({
      id: "route-start-marker",
      type: "circle",
      source: "route-markers",
      filter: ["==", ["get", "type"], "start"],
      paint: {
        "circle-radius": MAP_CONFIG.MARKER_STYLE.radius,
        "circle-color": MAP_CONFIG.MARKER_STYLE.startColor,
        "circle-stroke-width": MAP_CONFIG.MARKER_STYLE.strokeWidth,
        "circle-stroke-color": MAP_CONFIG.MARKER_STYLE.strokeColor,
        "circle-opacity": 1,
      },
    });

    // Add layer for end marker
    map.addLayer({
      id: "route-end-marker",
      type: "circle",
      source: "route-markers",
      filter: ["==", ["get", "type"], "end"],
      paint: {
        "circle-radius": MAP_CONFIG.MARKER_STYLE.radius,
        "circle-color": MAP_CONFIG.MARKER_STYLE.endColor,
        "circle-stroke-width": MAP_CONFIG.MARKER_STYLE.strokeWidth,
        "circle-stroke-color": MAP_CONFIG.MARKER_STYLE.strokeColor,
        "circle-opacity": 1,
      },
    });

    console.log("MapComponent: Added highlighted route layers and markers");
  }, []);

  const updateHighlightedRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    try {
      // Add source if it doesn't exist
      if (!map.getSource("highlighted-route")) {
        addHighlightedRouteSource();
      }

      const source = map.getSource(
        "highlighted-route",
      ) as mapboxgl.GeoJSONSource;
      const markerSource = map.getSource(
        "route-markers",
      ) as mapboxgl.GeoJSONSource;

      if (!source) return;

      if (!highlightedRoute) {
        // Clear highlighted route and markers
        source.setData({
          type: "FeatureCollection",
          features: [],
        });
        if (markerSource) {
          markerSource.setData({
            type: "FeatureCollection",
            features: [],
          });
        }
        console.log("MapComponent: Cleared highlighted route and markers");
        return;
      }

      // Create GeoJSON for the highlighted route
      const geoJSONData = createRouteGeoJSON(highlightedRoute);

      source.setData(geoJSONData);

      // Add start and end markers
      if (markerSource && highlightedRoute.points.length >= 2) {
        const startPoint = highlightedRoute.points[0];
        const endPoint =
          highlightedRoute.points[highlightedRoute.points.length - 1];

        const markerData = {
          type: "FeatureCollection" as const,
          features: [
            {
              type: "Feature" as const,
              properties: { type: "start", routeId: highlightedRoute.id },
              geometry: {
                type: "Point" as const,
                coordinates: [startPoint.lng, startPoint.lat],
              },
            },
            {
              type: "Feature" as const,
              properties: { type: "end", routeId: highlightedRoute.id },
              geometry: {
                type: "Point" as const,
                coordinates: [endPoint.lng, endPoint.lat],
              },
            },
          ],
        };

        markerSource.setData(markerData);
      }

      // Fit the map to show the highlighted route
      if (geoJSONData.features.length > 0) {
        const coordinates = geoJSONData.features[0].geometry.coordinates as [
          number,
          number,
        ][];
        const bounds = calculateBounds(coordinates);
        map.fitBounds(bounds, {
          padding: MAP_CONFIG.FIT_BOUNDS_PADDING + 30, // Extra padding for highlighted route
          duration: MAP_CONFIG.HIGHLIGHT_ANIMATION_DURATION,
        });
      }

      console.log(
        "MapComponent: Updated highlighted route",
        highlightedRoute.id,
      );
    } catch (error) {
      console.error("Failed to update highlighted route:", error);
    }
  }, [addHighlightedRouteSource, highlightedRoute]);

  const updateLocationData = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    try {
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

      // Create GeoJSON for the path
      const geoJSONData = createPathGeoJSON(filteredData);
      console.log("MapComponent: Created path GeoJSON", geoJSONData);

      // Update the source with new data
      if (!map.getSource("path")) {
        appPathSource();
      }

      const source = map.getSource("path") as mapboxgl.GeoJSONSource;

      if (source) {
        source.setData({
          type: "FeatureCollection",
          features: [],
        });
      }

      console.log(
        "MapComponent: Setting GeoJSON data",
        JSON.stringify(geoJSONData),
      );

      // Add highlighted property to features to control opacity
      const enhancedGeoJSONData = {
        ...geoJSONData,
        features: geoJSONData.features.map((feature) => ({
          ...feature,
          properties: {
            ...feature.properties,
            highlighted: highlightedRoute ? "no" : null,
          },
        })),
      };

      source.setData(enhancedGeoJSONData);

      // Only fit bounds if no highlighted route is selected
      if (!highlightedRoute) {
        const coordinates =
          geoJSONData?.features.flatMap((feat) => {
            return feat.geometry?.coordinates;
          }) || [];
        const bounds = calculateBounds(coordinates);
        console.log("MapComponent: Calculated bounds", bounds);

        map.fitBounds(bounds, {
          padding: MAP_CONFIG.FIT_BOUNDS_PADDING,
          duration: MAP_CONFIG.ANIMATION_DURATION,
        });
      }

      console.log("MapComponent: Path updated successfully");
    } catch (error) {
      console.error("Failed to update map with location data:", error);
    }
  }, [appPathSource, locationData, highlightedRoute]);

  useEffect(() => updateLocationData(), [updateLocationData]);

  // Update highlighted route when it changes
  useEffect(() => updateHighlightedRoute(), [updateHighlightedRoute]);

  // Update avatar position when position changes
  useEffect(() => updateAvatarPosition(), [updateAvatarPosition]);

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

      // Wait for map to load before adding sources and layers
      map.on("load", () => {
        // Store map reference
        mapRef.current = map;

        console.log("MapComponent: Map loaded, adding source and layer");
        updateLocationData();
        updateHighlightedRoute();
        updateAvatarPosition();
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
