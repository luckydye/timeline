import type { LocationPoint } from "../types";

export interface DetectedRoute {
  id: string;
  points: LocationPoint[];
  startTime: string;
  endTime: string;
  distance: number; // in kilometers
  duration: number; // in minutes
  averageSpeed: number; // in km/h
  color: string; // hex color for map display
}

/**
 * Configuration for route detection algorithm
 */
export interface RouteDetectionConfig {
  maxTimeGap: number; // Maximum time gap in minutes before considering a new route
  maxDistanceJump: number; // Maximum distance jump in km before considering a new route
  minRoutePoints: number; // Minimum points required to consider a valid route
  minRouteDuration: number; // Minimum duration in minutes to consider a valid route
}

const DEFAULT_CONFIG: RouteDetectionConfig = {
  maxTimeGap: 10, // 10 minutes
  maxDistanceJump: 10, // 10 km
  minRoutePoints: 3,
  minRouteDuration: 5, // 5 minutes
};

/**
 * Calculate distance between two points using Haversine formula
 */
export function calculateDistance(
  point1: LocationPoint,
  point2: LocationPoint,
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((point2.lat - point1.lat) * Math.PI) / 180;
  const dLng = ((point2.lng - point1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((point1.lat * Math.PI) / 180) *
      Math.cos((point2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculate time difference between two points in minutes
 */
export function calculateTimeDifference(
  point1: LocationPoint,
  point2: LocationPoint,
): number {
  const time1 = new Date(point1.timestamp).getTime();
  const time2 = new Date(point2.timestamp).getTime();
  return Math.abs(time2 - time1) / (1000 * 60);
}

/**
 * Calculate total distance for a route
 */
export function calculateRouteDistance(points: LocationPoint[]): number {
  if (points.length < 2) return 0;

  let totalDistance = 0;
  for (let i = 1; i < points.length; i++) {
    totalDistance += calculateDistance(points[i - 1], points[i]);
  }
  return Math.round(totalDistance * 100) / 100; // Round to 2 decimal places
}

/**
 * Calculate route duration in minutes
 */
export function calculateRouteDuration(points: LocationPoint[]): number {
  if (points.length < 2) return 0;

  const startTime = new Date(points[0].timestamp).getTime();
  const endTime = new Date(points[points.length - 1].timestamp).getTime();
  return Math.round((endTime - startTime) / (1000 * 60));
}

/**
 * Calculate average speed for a route
 */
export function calculateAverageSpeed(
  distance: number,
  duration: number,
): number {
  if (duration === 0) return 0;
  return Math.round((distance / (duration / 60)) * 100) / 100; // km/h rounded to 2 decimal places
}

/**
 * Generate a color for a route based on its index
 */
export function generateRouteColor(index: number): string {
  const colors = [
    "#3B82F6", // blue
    "#EF4444", // red
    "#10B981", // green
    "#F59E0B", // amber
    "#8B5CF6", // purple
    "#EC4899", // pink
    "#06B6D4", // cyan
    "#84CC16", // lime
    "#F97316", // orange
    "#6366F1", // indigo
  ];
  return colors[index % colors.length];
}

/**
 * Detect and split location data into separate routes
 */
export function detectRoutes(
  locationData: LocationPoint[],
  config: Partial<RouteDetectionConfig> = {},
): DetectedRoute[] {
  const finalConfig = { ...DEFAULT_CONFIG, ...config };

  if (locationData.length < finalConfig.minRoutePoints) {
    return [];
  }

  // Sort points by timestamp to ensure chronological order
  const sortedPoints = [...locationData].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  const routes: DetectedRoute[] = [];
  let currentRoute: LocationPoint[] = [sortedPoints[0]];
  let routeIndex = 0;

  for (let i = 1; i < sortedPoints.length; i++) {
    const currentPoint = sortedPoints[i];
    const previousPoint = sortedPoints[i - 1];

    // Calculate time gap and distance jump
    const timeGap = calculateTimeDifference(previousPoint, currentPoint);
    const distanceJump = calculateDistance(previousPoint, currentPoint);

    // Check if we should start a new route
    const shouldStartNewRoute =
      timeGap > finalConfig.maxTimeGap ||
      distanceJump > finalConfig.maxDistanceJump;

    if (shouldStartNewRoute) {
      // Finish current route if it meets minimum requirements
      if (
        currentRoute.length >= finalConfig.minRoutePoints &&
        calculateRouteDuration(currentRoute) >= finalConfig.minRouteDuration
      ) {
        const distance = calculateRouteDistance(currentRoute);
        const duration = calculateRouteDuration(currentRoute);

        routes.push({
          id: `route_${routeIndex}_${Date.now()}`,
          points: currentRoute,
          startTime: currentRoute[0].timestamp,
          endTime: currentRoute[currentRoute.length - 1].timestamp,
          distance,
          duration,
          averageSpeed: calculateAverageSpeed(distance, duration),
          color: generateRouteColor(routeIndex),
        });
        routeIndex++;
      }

      // Start new route
      currentRoute = [currentPoint];
    } else {
      // Add point to current route
      currentRoute.push(currentPoint);
    }
  }

  // Don't forget the last route
  if (
    currentRoute.length >= finalConfig.minRoutePoints &&
    calculateRouteDuration(currentRoute) >= finalConfig.minRouteDuration
  ) {
    const distance = calculateRouteDistance(currentRoute);
    const duration = calculateRouteDuration(currentRoute);

    routes.push({
      id: `route_${routeIndex}_${Date.now()}`,
      points: currentRoute,
      startTime: currentRoute[0].timestamp,
      endTime: currentRoute[currentRoute.length - 1].timestamp,
      distance,
      duration,
      averageSpeed: calculateAverageSpeed(distance, duration),
      color: generateRouteColor(routeIndex),
    });
  }

  return routes.filter((route) => {
    return route.distance > 0.2;
  });
}

/**
 * Format time for display
 */
export function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format distance for display
 */
export function formatDistance(distance: number): string {
  return distance < 1
    ? `${Math.round(distance * 1000)}m`
    : `${distance.toFixed(1)}km`;
}

/**
 * Format duration for display
 */
export function formatDuration(duration: number): string {
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;
  if (hours > 0) {
    return `${hours}h ${Math.round(minutes)}m`;
  }
  return `${Math.round(minutes)}m`;
}

/**
 * Format speed for display
 */
export function formatSpeed(speed: number): string {
  return `${speed.toFixed(1)} km/h`;
}

/**
 * Generate a default route name based on route data
 */
export function generateRouteName(route: DetectedRoute): string {
  const date = new Date(route.startTime);
  const timeStr = date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const dateStr = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  return `Route ${dateStr} ${timeStr}`;
}

/**
 * Generate a default route description based on route data
 */
export function generateRouteDescription(route: DetectedRoute): string {
  const date = new Date(route.startTime).toLocaleDateString();
  return `${formatDistance(route.distance)} journey on ${date} • ${formatDuration(route.duration)} duration • ${formatSpeed(route.averageSpeed)} avg speed`;
}

/**
 * Get route summary statistics
 */
export function getRoutesSummary(routes: DetectedRoute[]) {
  if (routes.length === 0) {
    return {
      totalRoutes: 0,
      totalDistance: 0,
      totalDuration: 0,
      averageSpeed: 0,
    };
  }

  const totalDistance = routes.reduce((sum, route) => sum + route.distance, 0);
  const totalDuration = routes.reduce((sum, route) => sum + route.duration, 0);
  const averageSpeed =
    totalDuration > 0 ? totalDistance / (totalDuration / 60) : 0;

  return {
    totalRoutes: routes.length,
    totalDistance: Math.round(totalDistance * 100) / 100,
    totalDuration: Math.round(totalDuration),
    averageSpeed: Math.round(averageSpeed * 100) / 100,
  };
}
