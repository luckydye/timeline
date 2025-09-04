import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";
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
import type { UnifiedPlace, MapPerson } from "../types";
import { MapControls } from "./MapControls";
import { API_CONFIG } from "../config";
import { Marker } from "mapbox-gl";

/**
 * Interface for MapComponent ref methods
 * Allows parent components to programmatically control the map
 */
export interface MapComponentRef {
  centerToUserPosition: () => void;
}

/**
 * Map component that displays location data using Mapbox GL JS
 * Handles map initialization, data visualization, and cleanup
 *
 * Note: This component requires a Mapbox access token to be set.
 * Set VITE_MAPBOX_ACCESS_TOKEN in your environment variables.
 */
export const MapComponent = forwardRef<
  MapComponentRef,
  {
    locationData: LocationPoint[];
    position?: LocationPoint;
    highlightedRoute?: DetectedRoute | null;
    savedPlaces?: UnifiedPlace[];
    locations?: [];
    selectedPlace?: UnifiedPlace | null;
    people?: MapPerson[];
    className?: string;
    settings?: any;
    onPlaceClick?: (place: UnifiedPlace) => void;
    onPersonClick?: (person: MapPerson) => void;
  }
>(
  (
    {
      locationData,
      position,
      highlightedRoute,
      savedPlaces = [],
      locations = [],
      selectedPlace,
      onPlaceClick,
      onPersonClick,
    },
    ref,
  ) => {
    const mapContainerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const [loading, setLoading] = useState(true);
    const [isCompassEnabled, setIsCompassEnabled] = useState(false);
    const [currentBearing, setCurrentBearing] = useState(0);
    const [isCentering, setIsCentering] = useState(false);
    const [isFittingBounds, setIsFittingBounds] = useState(false);

    const addAvatarSource = useCallback(() => {
      if (loading) return;

      const map = mapRef.current;
      if (map.getSource("avatar")) return;

      // Add a source for the avatar position
      map.addSource("avatar", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      // Add a layer to display the avatar as a circle
      map.addLayer({
        id: "avatar-layer",
        type: "circle",
        source: "avatar",
        paint: {
          "circle-radius": 12,
          "circle-color": "#007cbf",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 1,
        },
      });
    }, [loading]);

    const updateAvatarPosition = useCallback(() => {
      if (loading || !position) return;
      const map = mapRef.current;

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
    }, [addAvatarSource, position, loading]);

    const appPathSource = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      // Add a source for the path data
      map.addSource("path", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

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
    }, [loading]);

    const addHighlightedRouteSource = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      if (map.getSource("highlighted-route")) return;

      // Add a source for the highlighted route
      map.addSource("highlighted-route", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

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
    }, [loading]);

    const addSavedPlacesSource = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      if (map.getSource("saved-places")) return;

      // Add a source for saved places
      map.addSource("saved-places", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      // Add layer for saved places markers
      map.addLayer({
        id: "saved-places-layer",
        type: "circle",
        source: "saved-places",
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], true],
            12, // Larger radius for selected place
            8, // Normal radius
          ],
          "circle-color": [
            "case",
            ["==", ["get", "selected"], true],
            "#ef4444", // Red for selected place
            "#f59e0b", // Orange for normal places
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-opacity": 0.9,
        },
      });

      // Add layer for saved places labels
      map.addLayer({
        id: "saved-places-labels",
        type: "symbol",
        source: "saved-places",
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
          "text-offset": [0, 2],
          "text-anchor": "top",
          "text-size": 12,
          "text-max-width": 10,
          "symbol-z-order": "viewport-y",
        },
        paint: {
          "text-color": "#374151",
          "text-halo-color": "#ffffff",
          "text-halo-width": 1,
          "text-opacity": [
            "case",
            ["==", ["get", "selected"], true],
            1, // Full opacity for selected place
            0.8, // Slightly transparent for normal places
          ],
        },
      });

      // Add click handler for saved places
      map.on("click", "saved-places-layer", (e) => {
        const features = e.features;
        if (features && features.length > 0) {
          const feature = features[0];
          const placeId = feature.properties?.placeId;
          if (placeId && onPlaceClick) {
            // Find the place by ID in the savedPlaces array
            const place = savedPlaces.find((p) => p.id === placeId);
            if (place) {
              onPlaceClick(place);
            }
          }
        }
      });

      // Change cursor on hover
      map.on("mouseenter", "saved-places-layer", () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", "saved-places-layer", () => {
        map.getCanvas().style.cursor = "";
      });

      console.log("MapComponent: Added saved places layers");
    }, [loading, onPlaceClick]);

    const updateSavedPlaces = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      try {
        // Add source if it doesn't exist
        if (!map.getSource("saved-places")) {
          addSavedPlacesSource();
        }

        const source = map.getSource("saved-places") as mapboxgl.GeoJSONSource;
        if (!source) return;

        // Create GeoJSON features for saved places
        const features = savedPlaces.map((place) => {
          const [lng, lat] = place.coordinates;
          const isSelected = selectedPlace === place;

          return {
            type: "Feature" as const,
            geometry: {
              type: "Point" as const,
              coordinates: [lng, lat],
            },
            properties: {
              name: place.name,
              selected: isSelected,
              placeId: place.id,
              source: place.source,
            },
          };
        });

        const geoJSONData = {
          type: "FeatureCollection" as const,
          features,
        };

        source.setData(geoJSONData);

        console.log("MapComponent: Updated saved places", {
          totalPlaces: savedPlaces.length,
          selectedPlace: selectedPlace ? "yes" : "no",
        });

        // If a place is selected, fit the map to show it
        if (selectedPlace && !highlightedRoute) {
          const [lng, lat] = selectedPlace.coordinates;
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 14), // Ensure minimum zoom level
            duration: MAP_CONFIG.ANIMATION_DURATION || 1000,
          });
        }
      } catch (error) {
        console.error("Failed to update saved places:", error);
      }
    }, [
      addSavedPlacesSource,
      savedPlaces,
      selectedPlace,
      loading,
      highlightedRoute,
    ]);

    const addPeopleSource = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      if (map.getSource("people")) return;

      // Add a source for people
      map.addSource("people", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [],
        },
      });

      // Add layer for people profile pictures
      map.addLayer({
        id: "people-layer",
        type: "symbol",
        source: "people",
        layout: {
          "icon-image": ["get", "profileImage"],
          "icon-size": 0.8,
          "icon-allow-overlap": true,
          "icon-ignore-placement": true,
          "icon-anchor": "center",
        },
        paint: {
          "icon-opacity": ["case", ["==", ["get", "isOnline"], true], 1.0, 0.7],
        },
      });

      // Add layer for people names/status
      map.addLayer({
        id: "people-labels",
        type: "symbol",
        source: "people",
        layout: {
          "text-field": ["get", "name"],
          "text-font": ["Open Sans Semibold", "Arial Unicode MS Bold"],
          "text-offset": [0, 2.5],
          "text-anchor": "top",
          "text-size": 11,
          "text-max-width": 8,
          "symbol-z-order": "viewport-y",
        },
        paint: {
          "text-color": "#374151",
          "text-halo-color": "#ffffff",
          "text-halo-width": 2,
          "text-opacity": 0.9,
        },
      });

      // Add online status indicator layer
      map.addLayer({
        id: "people-status",
        type: "circle",
        source: "people",
        filter: ["==", ["get", "isOnline"], true],
        paint: {
          "circle-radius": 6,
          "circle-color": "#10b981", // green for online
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
          "circle-translate": [12, -12], // offset from profile picture
        },
      });

      // Add click handler for people
      map.on("click", "people-layer", (e) => {
        const features = e.features;
        if (features && features.length > 0) {
          const feature = features[0];
          const personId = feature.properties?.personId;
          if (personId && onPersonClick) {
            // Find the person by ID in the people array
            const person = locations.find((p) => p.id === personId);
            if (person) {
              onPersonClick(person);
            }
          }
        }
      });

      // Change cursor on hover
      map.on("mouseenter", "people-layer", () => {
        map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", "people-layer", () => {
        map.getCanvas().style.cursor = "";
      });

      console.log("MapComponent: Added people layers");
    }, [loading, onPersonClick, locations]);

    const updatePeople = useCallback(async () => {
      if (loading) return;
      const map = mapRef.current;

      const markers = [];

      // Add source if it doesn't exist
      if (!map.getSource("people")) {
        addPeopleSource();
      }

      const source = map.getSource("people") as mapboxgl.GeoJSONSource;
      if (!source) return;

      // Load profile images into the map style
      for (const person of locations) {
        const imageId = `profile-${person.id}`;

        // Check if image is already loaded
        if (!map.hasImage(imageId)) {
          try {
            // Create a rounded profile image
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = API_CONFIG.BASE_URL + person.user?.image.url;
            img.className = "rounded-full overflow-hidden object-cover";

            const div = document.createElement("div");
            div.className =
              "rounded-full w-12 h-12 overflow-hidden bg-white p-0.5";
            div.append(img);

            const m = new Marker(div).setLngLat(person.location).addTo(map);
            markers.push(m);
          } catch (error) {
            console.error(
              `Failed to load profile image for ${person.name}:`,
              error,
            );
          }
        }
      }

      // Create GeoJSON features for people
      const features = locations.map((person) => {
        console.log(person);
        const [lng, lat] = person.location;
        const imageId = map.hasImage(`profile-${person.id}`)
          ? `profile-${person.id}`
          : `profile-default`;

        return {
          type: "Feature" as const,
          geometry: {
            type: "Point" as const,
            coordinates: [lng, lat],
          },
          properties: {
            name: person.user.email,
            personId: person.id,
            profileImage: imageId,
          },
        };
      });

      const geoJSONData = {
        type: "FeatureCollection" as const,
        features,
      };

      source.setData(geoJSONData);

      return () => {
        markers.forEach((m) => m.remove());
      };
    }, [addPeopleSource, locations, loading]);

    const updateHighlightedRoute = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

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
            padding: MAP_CONFIG.FIT_BOUNDS_PADDING,
            offset: window.innerWidth < 768 ? [0, 0] : [-100, 0],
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
    }, [addHighlightedRouteSource, highlightedRoute, loading]);

    const updateLocationData = useCallback(() => {
      if (loading) return;
      const map = mapRef.current;

      // Filter data for better visualization
      const filteredData = filterLocationDataForMap(locationData);

      if (filteredData.length === 0) {
        console.log("MapComponent: No data after filtering");
        return;
      }

      // Create GeoJSON for the path
      const geoJSONData = createPathGeoJSON(filteredData);

      // Update the source with new data
      if (!map.getSource("path")) {
        appPathSource();
      }

      const source = map.getSource("path");

      source?.setData({
        type: "FeatureCollection",
        features: [],
      });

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

      source?.setData(enhancedGeoJSONData);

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
          offset: window.innerWidth < 768 ? [0, 0] : [-100, 0],
          duration: MAP_CONFIG.ANIMATION_DURATION,
        });
      }

      console.log("MapComponent: Path updated successfully");
    }, [appPathSource, locationData, highlightedRoute, loading]);

    useEffect(() => updateLocationData(), [updateLocationData]);

    // Update highlighted route when it changes
    useEffect(() => updateHighlightedRoute(), [updateHighlightedRoute]);

    // Update saved places when they change
    useEffect(() => updateSavedPlaces(), [updateSavedPlaces]);

    // Update people when they change
    useEffect(() => {
      updatePeople();
    }, [updatePeople]);

    // Update avatar position when position changes
    useEffect(() => updateAvatarPosition(), [updateAvatarPosition]);

    // Initialize map on component mount
    useEffect(() => {
      if (mapRef.current) return;

      // Check for Mapbox access token
      const accessToken =
        import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ||
        "pk.eyJ1IjoibHVja3lkeWUiLCJhIjoiY21lenM4em1yMHAwczJscjF0eDA1ODB1ayJ9.bx7zYl1if-gzkmic9ZmEpg";

      if (!accessToken) {
        const errorMsg =
          "Mapbox access token not found. Please set VITE_MAPBOX_ACCESS_TOKEN in your environment variables.";
        console.error(errorMsg);
        return;
      }

      // Set the access token
      mapboxglLibrary.accessToken = accessToken;

      // Initialize the map
      const map = new mapboxglLibrary.Map({
        container: mapContainerRef.current,
        style: MAP_CONFIG.STYLE_URL,
        center: MAP_CONFIG.DEFAULT_CENTER,
        zoom: MAP_CONFIG.DEFAULT_ZOOM,
        antialias: true, // Enable antialiasing for smoother rendering
      });

      mapRef.current = map;

      // Wait for map to load before adding sources and layers
      map.on("load", () => {
        setLoading(false);
        console.log("MapComponent: Map loaded");
      });

      // Handle map errors
      map.on("error", (e) => {
        console.error("Mapbox error:", e);
      });
    }, []);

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

    // Center map to latest location
    const centerToLatestLocation = useCallback(() => {
      console.log("MapComponent: centerToLatestLocation called", {
        mapExists: !!mapRef.current,
        locationDataExists: !!locationData,
        locationDataLength: locationData?.length || 0,
        loading,
        mapLoaded: mapRef.current?.loaded(),
      });

      if (!mapRef.current) {
        console.warn("MapComponent: mapRef.current is null");
        return;
      }
      if (!locationData || locationData.length === 0) {
        console.warn("MapComponent: No location data available");
        return;
      }
      if (loading) {
        console.warn("MapComponent: Map is still loading");
        return;
      }
      if (!mapRef.current.loaded()) {
        console.warn("MapComponent: Map is not fully loaded yet");
        return;
      }

      setIsCentering(true);
      const latestLocation = locationData[locationData.length - 1];

      try {
        mapRef.current.flyTo({
          center: [latestLocation.lng, latestLocation.lat],
          zoom: 16,
          duration: 1000,
        });
        console.log("MapComponent: flyTo command executed successfully");
      } catch (error) {
        console.error("MapComponent: Error during flyTo", error);
        setIsCentering(false);
        return;
      }

      // Reset loading state after animation
      setTimeout(() => {
        setIsCentering(false);
        console.log("MapComponent: centerToLatestLocation animation complete");
      }, 1200);
    }, [locationData, loading]);

    // Center map to user's current position (avatar)
    // This function is exposed via ref to allow external components to focus on the user
    const centerToUserPosition = useCallback(() => {
      console.log("MapComponent: centerToUserPosition called", {
        mapExists: !!mapRef.current,
        positionExists: !!position,
        loading,
        mapLoaded: mapRef.current?.loaded(),
      });

      if (!mapRef.current) {
        console.warn("MapComponent: mapRef.current is null");
        return;
      }
      if (!position) {
        console.warn("MapComponent: No user position available");
        return;
      }
      if (loading) {
        console.warn("MapComponent: Map is still loading");
        return;
      }
      if (!mapRef.current.loaded()) {
        console.warn("MapComponent: Map is not fully loaded yet");
        return;
      }

      setIsCentering(true);

      try {
        mapRef.current.flyTo({
          center: [position.lng, position.lat],
          zoom: 16,
          duration: 1000,
        });
        console.log(
          "MapComponent: flyTo user position command executed successfully",
        );
      } catch (error) {
        console.error("MapComponent: Error during flyTo user position", error);
        setIsCentering(false);
        return;
      }

      // Reset loading state after animation
      setTimeout(() => {
        setIsCentering(false);
        console.log("MapComponent: centerToUserPosition animation complete");
      }, 1200);
    }, [position, loading]);

    // Expose functions to parent component via ref
    // This allows components like UserProfileIcons to trigger map focus actions
    useImperativeHandle(
      ref,
      () => ({
        centerToUserPosition,
      }),
      [centerToUserPosition],
    );

    // Fit map to show all location data
    const fitToBounds = useCallback(() => {
      console.log("MapComponent: fitToBounds called", {
        mapExists: !!mapRef.current,
        locationDataExists: !!locationData,
        locationDataLength: locationData?.length || 0,
        loading,
        mapLoaded: mapRef.current?.loaded(),
      });

      if (!mapRef.current) {
        console.warn("MapComponent: mapRef.current is null");
        return;
      }
      if (!locationData || locationData.length === 0) {
        console.warn("MapComponent: No location data available");
        return;
      }
      if (loading) {
        console.warn("MapComponent: Map is still loading");
        return;
      }
      if (!mapRef.current.loaded()) {
        console.warn("MapComponent: Map is not fully loaded yet");
        return;
      }

      setIsFittingBounds(true);

      try {
        if (locationData.length === 1) {
          // If only one point, center on it
          const point = locationData[0];
          mapRef.current.flyTo({
            center: [point.lng, point.lat],
            zoom: 16,
            duration: 1000,
          });
        } else {
          // Calculate bounds for all location points
          const coordinates: [number, number][] = locationData.map((point) => [
            point.lng,
            point.lat,
          ]);
          const bounds = calculateBounds(coordinates);
          console.log("MapComponent: Fitting to bounds", {
            bounds,
            coordCount: coordinates.length,
          });

          mapRef.current.fitBounds(bounds, {
            padding: 50,
            duration: 1000,
          });
        }
        console.log("MapComponent: fitToBounds command executed successfully");
      } catch (error) {
        console.error("MapComponent: Error during fitToBounds", error);
        setIsFittingBounds(false);
        return;
      }

      // Reset loading state after animation
      setTimeout(() => {
        setIsFittingBounds(false);
        console.log("MapComponent: fitToBounds animation complete");
      }, 1200);
    }, [locationData, loading]);

    // Toggle compass mode
    const toggleCompass = useCallback(() => {
      console.log("MapComponent: toggleCompass called", {
        mapExists: !!mapRef.current,
        currentCompassState: isCompassEnabled,
        loading,
        mapLoaded: mapRef.current?.loaded(),
      });

      if (!mapRef.current) {
        console.warn("MapComponent: mapRef.current is null");
        return;
      }
      if (loading) {
        console.warn("MapComponent: Map is still loading");
        return;
      }
      if (!mapRef.current.loaded()) {
        console.warn("MapComponent: Map is not fully loaded yet");
        return;
      }

      const newCompassState = !isCompassEnabled;
      console.log("MapComponent: Setting compass state to", newCompassState);
      setIsCompassEnabled(newCompassState);

      try {
        if (newCompassState) {
          console.log("MapComponent: Enabling compass mode");
          // Enable compass mode - rotate map to north
          mapRef.current.easeTo({
            bearing: 0,
            pitch: 0,
            duration: 800,
          });

          // Track bearing changes
          const handleRotate = () => {
            setCurrentBearing(mapRef.current?.getBearing() || 0);
          };

          mapRef.current.on("rotate", handleRotate);

          // Add compass control with custom styling
          const compass = new mapboxglLibrary.NavigationControl({
            showCompass: true,
            showZoom: false,
            visualizePitch: true,
          });
          mapRef.current.addControl(compass, "top-left");
          console.log("MapComponent: Compass mode enabled");
        } else {
          console.log("MapComponent: Disabling compass mode");
          // Disable compass mode - remove compass control and event listeners
          mapRef.current.off("rotate");
          setCurrentBearing(0);

          const controls = mapRef.current._controls;
          controls.forEach((control: any) => {
            if (control instanceof mapboxglLibrary.NavigationControl) {
              mapRef.current?.removeControl(control);
            }
          });

          // Reset to default view
          mapRef.current.easeTo({
            bearing: 0,
            pitch: 0,
            duration: 500,
          });
          console.log("MapComponent: Compass mode disabled");
        }
      } catch (error) {
        console.error("MapComponent: Error during compass toggle", error);
        // Reset state on error
        setIsCompassEnabled(isCompassEnabled);
      }
    }, [isCompassEnabled, loading]);

    return (
      <div className="relative w-full h-full">
        <div ref={mapContainerRef} className="w-full h-full" />
        <MapControls
          locationData={locationData}
          onCenterToLatest={centerToLatestLocation}
          onToggleCompass={toggleCompass}
          onFitToBounds={fitToBounds}
          isCompassEnabled={isCompassEnabled}
          currentBearing={currentBearing}
          isCentering={isCentering}
          isFittingBounds={isFittingBounds}
          isMapLoaded={!loading}
        />
      </div>
    );
  },
);

MapComponent.displayName = "MapComponent";
