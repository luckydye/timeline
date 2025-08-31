// Helper function to calculate distance between two points in meters
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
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

// Default map configuration
export const MAP_CONFIG = {
  DEFAULT_CENTER: [50.4356, 7.8092] as [number, number],
  DEFAULT_ZOOM: 13,
  TILE_LAYER_URL: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  TILE_LAYER_ATTRIBUTION: '© OpenStreetMap contributors',
  PATH_STYLE: {
    color: '#e74c3c',
    weight: 10,
    opacity: 1,
  },
  FIT_BOUNDS_PADDING: [20, 20] as [number, number],
};

// Type definitions for Leaflet objects (to help with TypeScript)
export interface LeafletMap {
  setView(center: [number, number], zoom: number): LeafletMap;
  fitBounds(bounds: any, options?: any): void;
  remove(): void;
}

export interface LeafletLayer {
  addTo(map: LeafletMap): LeafletLayer;
  clearLayers(): void;
  addLayer(layer: any): void;
}
