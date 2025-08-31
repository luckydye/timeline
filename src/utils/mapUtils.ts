import type mapboxgl from "mapbox-gl";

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
  // Padding for fit bounds
  FIT_BOUNDS_PADDING: 50,
  // Animation options
  ANIMATION_DURATION: 1000,
};

// Type definitions for Mapbox objects
export interface MapboxMap extends mapboxgl.Map {}

export interface MapboxSource extends mapboxgl.GeoJSONSource {}

// Helper function to create GeoJSON from location points
export function createPathGeoJSON(
  coordinates: [number, number][],
): GeoJSON.Feature<GeoJSON.LineString> {
  console.log("createPathGeoJSON: Creating GeoJSON", {
    coordinatesLength: coordinates.length,
    sampleCoordinates: coordinates.slice(0, 3),
  });

  const geoJSON = {
    type: "Feature" as const,
    properties: {},
    geometry: {
      type: "LineString" as const,
      coordinates, // Mapbox expects [longitude, latitude] format
    },
  };

  console.log("createPathGeoJSON: Created GeoJSON", geoJSON);
  return geoJSON;
}

// Helper function to convert lat/lng to Mapbox coordinate format
export function convertToMapboxCoordinates(
  points: { lat: number; lng: number }[],
): [number, number][] {
  console.log("convertToMapboxCoordinates: Converting points", {
    inputLength: points.length,
    firstPoint: points[0],
    lastPoint: points[points.length - 1],
  });

  const converted = points.map((point) => [point.lng, point.lat]); // [longitude, latitude]

  console.log("convertToMapboxCoordinates: Converted coordinates", {
    outputLength: converted.length,
    firstCoord: converted[0],
    lastCoord: converted[converted.length - 1],
  });

  return converted;
}

// Helper function to calculate bounds for an array of coordinates
export function calculateBounds(
  coordinates: [number, number][],
): [[number, number], [number, number]] {
  console.log("calculateBounds: Input coordinates", {
    length: coordinates.length,
    firstCoord: coordinates[0],
    lastCoord: coordinates[coordinates.length - 1],
  });

  if (coordinates.length === 0) {
    console.log("calculateBounds: No coordinates, returning default bounds");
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

  const bounds: [[number, number], [number, number]] = [
    [minLng, minLat],
    [maxLng, maxLat],
  ];

  console.log("calculateBounds: Calculated bounds", bounds);
  return bounds;
}
