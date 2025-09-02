import type { LocationPoint } from "../hooks";
import type { DetectedRoute } from "./routeUtils";

// Helper function to calculate distance between two points in meters
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// Default map configuration for Mapbox
export const MAP_CONFIG = {
  // Default center coordinates [longitude, latitude] - note the order change from Leaflet
  DEFAULT_CENTER: [7.8092, 50.4356] as [number, number],
  DEFAULT_ZOOM: 13,
  // Mapbox style URL - you can change this to other Mapbox styles
  STYLE_URL: "mapbox://styles/mapbox/streets-v12",
  // Line style configuration for paths
  PATH_STYLE: {
    color: "#e74c3c",
    width: 4,
    opacity: 1,
  },
  // Highlighted route style
  HIGHLIGHTED_ROUTE_STYLE: {
    borderWidth: 10,
    width: 7,
    opacity: 1,
    borderOpacity: 0.95,
    blur: 0.5,
  },
  // Marker style for route start/end points
  MARKER_STYLE: {
    radius: 8,
    strokeWidth: 3,
    strokeColor: "#ffffff",
    startColor: "#22c55e", // Green
    endColor: "#ef4444", // Red
  },
  // Padding for fit bounds
  FIT_BOUNDS_PADDING: 100,
  // Animation options
  ANIMATION_DURATION: 500,
  HIGHLIGHT_ANIMATION_DURATION: 500,
};

// Type definitions for Mapbox objects
export interface MapboxMap extends mapboxgl.Map {}

export interface MapboxSource extends mapboxgl.GeoJSONSource {}

// Helper function to create GeoJSON from location points
export function createPathGeoJSON(filteredData: LocationPoint[]) {
  if (filteredData.length === 0) {
    return {
      type: "FeatureCollection" as const,
      features: [],
    };
  }

  const features: any[] = [];
  let currentSegment: LocationPoint[] = [filteredData[0]];
  const timeThresholdMs = 30 * 60 * 1000; // 30 minutes in milliseconds

  for (let i = 1; i < filteredData.length; i++) {
    const currentPoint = filteredData[i];
    const previousPoint = filteredData[i - 1];

    const currentTime = new Date(currentPoint.timestamp).getTime();
    const previousTime = new Date(previousPoint.timestamp).getTime();
    const timeDiff = currentTime - previousTime;

    if (timeDiff > timeThresholdMs) {
      // Create a LineString for the current segment if it has at least 2 points
      if (currentSegment.length >= 2) {
        const coordinates = currentSegment.map((point) => [
          point.lng,
          point.lat,
        ]);
        features.push({
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: coordinates, // Mapbox expects [longitude, latitude] format
          },
        });
      }
      // Start a new segment
      currentSegment = [currentPoint];
    } else {
      // Add point to current segment
      currentSegment.push(currentPoint);
    }
  }

  // Add the final segment if it has at least 2 points
  if (currentSegment.length >= 2) {
    const coordinates = currentSegment.map((point) => [point.lng, point.lat]);
    features.push({
      type: "Feature" as const,
      properties: {},
      geometry: {
        type: "LineString" as const,
        coordinates: coordinates,
      },
    });
  }

  return {
    type: "FeatureCollection" as const,
    features: features,
  };
}

// Helper function to calculate bounds for an array of coordinates
export function calculateBounds(
  coordinates: [number, number][],
): [[number, number], [number, number]] {
  if (coordinates.length === 0) {
    return [
      [0, 0],
      [0, 0],
    ];
  }

  let minLng = coordinates[0][0];
  let maxLng = coordinates[0][0];
  let minLat = coordinates[0][1];
  let maxLat = coordinates[0][1];

  coordinates.forEach((coord) => {
    if (coord && coord.length >= 2) {
      const [lng, lat] = coord;
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    }
  });

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

// Helper function to filter location data for map display
export const filterLocationDataForMap = (
  data: LocationPoint[],
): LocationPoint[] => {
  return data.filter((point, index, array) => {
    if (index === 0) return true; // Always keep the first point
    const prevPoint = array[index - 1];
    if (!prevPoint) return false;

    const currentTime = new Date(point.timestamp);
    const prevTime = new Date(prevPoint.timestamp);
    const timeDiffMs = currentTime.getTime() - prevTime.getTime();
    const timeDiffHours = timeDiffMs / (1000 * 60 * 30);

    const distance = calculateDistance(
      prevPoint.lat,
      prevPoint.lng,
      point.lat,
      point.lng,
    );

    // Filter out points that travel more than 1km in less than an hour
    if (timeDiffHours > 0.5) {
      return false;
    }

    return true;
  });
};

// Helper function to create GeoJSON from a DetectedRoute
export function createRouteGeoJSON(route: DetectedRoute) {
  if (!route || route.points.length === 0) {
    return {
      type: "FeatureCollection" as const,
      features: [],
    };
  }

  const coordinates = route.points.map((point) => [point.lng, point.lat]);

  return {
    type: "FeatureCollection" as const,
    features: [
      {
        type: "Feature" as const,
        properties: {
          color: route.color,
          routeId: route.id,
          distance: route.distance,
          duration: route.duration,
          averageSpeed: route.averageSpeed,
        },
        geometry: {
          type: "LineString" as const,
          coordinates: coordinates,
        },
      },
    ],
  };
}
