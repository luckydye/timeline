import type { LocationPoint, SavedRoute } from "../types";

export interface DetectedRoute {
  id: string;
  points: LocationPoint[];
  startTime: string;
  endTime: string;
  distance: number; // in kilometers
  duration: number; // in minutes
  averageSpeed: number; // in km/h
  color: string; // hex color for map display
  displacement: number; // straight-line distance from start to end
  efficiency: number; // displacement / total distance ratio
  maxSpeed: number; // maximum speed between consecutive points
  stationaryTime: number; // time spent not moving (in minutes)
}

/**
 * Configuration for route detection algorithm
 */
export interface RouteDetectionConfig {
  maxTimeGap: number; // Maximum time gap in minutes before considering a new route
  maxDistanceJump: number; // Maximum distance jump in km before considering a new route
  minRoutePoints: number; // Minimum points required to consider a valid route
  minRouteDuration: number; // Minimum duration in minutes to consider a valid route
  minDistance: number; // Minimum total distance in km to consider a valid route
  minDisplacement: number; // Minimum straight-line displacement in km
  maxReasonableSpeed: number; // Maximum reasonable speed in km/h (filters GPS jumps)
  minMovingSpeed: number; // Minimum speed in km/h to consider as "moving"
  stationaryRadius: number; // Radius in meters to consider as "stationary"
  maxStationaryRatio: number; // Maximum ratio of stationary time to total time
  minEfficiency: number; // Minimum route efficiency (displacement/distance ratio)
  gpsAccuracyThreshold: number; // Maximum distance in meters for GPS outlier detection
  stopSpeedThreshold: number; // Speed in km/h below which we consider "stopped"
  minStopDuration: number; // Minimum minutes stopped before splitting route
}

const DEFAULT_CONFIG: RouteDetectionConfig = {
  maxTimeGap: 10, // 10 minutes
  maxDistanceJump: 10, // 10 km
  minRoutePoints: 3, // 3 points minimum
  minRouteDuration: 5, // 5 minutes
  minDistance: 0.2, // 200m minimum - only filter very short movements
  minDisplacement: 0.05, // 50m displacement - very permissive
  maxReasonableSpeed: 300, // 300 km/h - very permissive for GPS errors
  minMovingSpeed: 0.5, // 0.5 km/h - very slow walking
  stationaryRadius: 100, // 100 meters - larger radius
  maxStationaryRatio: 0.95, // maximum 95% stationary time - very permissive
  minEfficiency: 0.05, // 5% efficiency - very permissive
  gpsAccuracyThreshold: 500, // 500 meters - very permissive GPS outlier detection
  stopSpeedThreshold: 1.5, // 1.5 km/h - speed below which we consider "stopped"
  minStopDuration: 3, // 3 minutes - minimum time stopped before splitting route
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
 * Calculate speed between two points in km/h
 */
export function calculateSpeed(
  point1: LocationPoint,
  point2: LocationPoint,
): number {
  const distance = calculateDistance(point1, point2);
  const timeDiff = calculateTimeDifference(point1, point2);
  if (timeDiff === 0) return 0;
  return distance / (timeDiff / 60); // km/h
}

/**
 * Detect and remove GPS outliers using distance and speed thresholds
 */
export function filterGpsOutliers(
  points: LocationPoint[],
  config: RouteDetectionConfig,
): LocationPoint[] {
  if (points.length <= 2) return points;

  const filtered: LocationPoint[] = [points[0]]; // Always keep first point

  for (let i = 1; i < points.length - 1; i++) {
    const prev = filtered[filtered.length - 1];
    const current = points[i];

    // Only filter out extremely unrealistic speeds
    const speedToPrev = calculateSpeed(prev, current);

    // Only skip if speed is completely unrealistic (likely GPS error)
    if (speedToPrev > config.maxReasonableSpeed) {
      continue;
    }

    filtered.push(current);
  }

  // Always keep last point if we have at least one filtered point
  if (filtered.length > 0) {
    filtered.push(points[points.length - 1]);
  }

  return filtered;
}

/**
 * Calculate the centroid (center point) of a set of coordinates
 */
export function calculateCentroid(points: LocationPoint[]): {
  lat: number;
  lng: number;
} {
  const sum = points.reduce(
    (acc, point) => ({
      lat: acc.lat + point.lat,
      lng: acc.lng + point.lng,
    }),
    { lat: 0, lng: 0 },
  );

  return {
    lat: sum.lat / points.length,
    lng: sum.lng / points.length,
  };
}

/**
 * Detect stationary periods in a route
 */
export function analyzeStationaryPeriods(
  points: LocationPoint[],
  config: RouteDetectionConfig,
): { stationaryTime: number; movingTime: number } {
  if (points.length < 2) {
    return { stationaryTime: 0, movingTime: 0 };
  }

  let stationaryTime = 0;
  let movingTime = 0;

  // Calculate centroid for stationary detection
  const centroid = calculateCentroid(points);

  for (let i = 1; i < points.length; i++) {
    const timeDiff = calculateTimeDifference(points[i - 1], points[i]);
    const distance = calculateDistance(points[i - 1], points[i]) * 1000; // meters

    // Check if within stationary radius
    const distanceFromCentroid =
      calculateDistance(points[i], {
        ...centroid,
        timestamp: points[i].timestamp,
      }) * 1000; // meters

    if (
      distance < config.stationaryRadius ||
      distanceFromCentroid < config.stationaryRadius
    ) {
      stationaryTime += timeDiff;
    } else {
      movingTime += timeDiff;
    }
  }

  return { stationaryTime, movingTime };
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
 * Calculate straight-line displacement (start to end distance)
 */
export function calculateDisplacement(points: LocationPoint[]): number {
  if (points.length < 2) return 0;
  return calculateDistance(points[0], points[points.length - 1]);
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
 * Calculate maximum speed in a route
 */
export function calculateMaxSpeed(points: LocationPoint[]): number {
  if (points.length < 2) return 0;

  let maxSpeed = 0;
  for (let i = 1; i < points.length; i++) {
    const speed = calculateSpeed(points[i - 1], points[i]);
    maxSpeed = Math.max(maxSpeed, speed);
  }
  return Math.round(maxSpeed * 100) / 100;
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
 * Check if a route represents meaningful movement
 */
export function isValidRoute(
  points: LocationPoint[],
  config: RouteDetectionConfig,
): boolean {
  if (points.length < config.minRoutePoints) {
    return false;
  }

  const distance = calculateRouteDistance(points);
  const duration = calculateRouteDuration(points);

  // Only basic distance and duration checks - keep it simple
  if (distance < config.minDistance || duration < config.minRouteDuration) {
    return false;
  }

  return true;
}

/**
 * Detect stop periods based on low speed
 */
function detectStopPeriods(
  points: LocationPoint[],
  config: RouteDetectionConfig,
): number[] {
  const stopIndices: number[] = [];

  if (points.length < 3) return stopIndices;

  let stopStartIndex = -1;

  for (let i = 1; i < points.length - 1; i++) {
    const speed = calculateSpeed(points[i - 1], points[i]);

    if (speed < config.stopSpeedThreshold) {
      // Start of a potential stop period
      if (stopStartIndex === -1) {
        stopStartIndex = i - 1;
      }
    } else {
      // End of stop period
      if (stopStartIndex !== -1) {
        const stopDuration = calculateTimeDifference(
          points[stopStartIndex],
          points[i - 1],
        );

        // If stop was long enough, mark it for route splitting
        if (stopDuration >= config.minStopDuration) {
          // Add the middle of the stop period as split point
          const splitIndex = Math.floor((stopStartIndex + i - 1) / 2);
          stopIndices.push(splitIndex);
        }

        stopStartIndex = -1;
      }
    }
  }

  // Handle stop period that continues to the end
  if (stopStartIndex !== -1) {
    const stopDuration = calculateTimeDifference(
      points[stopStartIndex],
      points[points.length - 1],
    );

    if (stopDuration >= config.minStopDuration) {
      const splitIndex = Math.floor((stopStartIndex + points.length - 1) / 2);
      stopIndices.push(splitIndex);
    }
  }

  return stopIndices;
}

/**
 * Detect and split location data into separate routes with enhanced filtering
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

  // First pass: remove GPS outliers
  const cleanedPoints = filterGpsOutliers(sortedPoints, finalConfig);

  if (cleanedPoints.length < finalConfig.minRoutePoints) {
    return [];
  }

  // Detect stop periods for route splitting
  const stopIndices = detectStopPeriods(cleanedPoints, finalConfig);
  const splitPoints = new Set(stopIndices);

  const routes: DetectedRoute[] = [];
  let currentRoute: LocationPoint[] = [cleanedPoints[0]];
  let routeIndex = 0;

  for (let i = 1; i < cleanedPoints.length; i++) {
    const currentPoint = cleanedPoints[i];
    const previousPoint = cleanedPoints[i - 1];

    // Calculate time gap and distance jump
    const timeGap = calculateTimeDifference(previousPoint, currentPoint);
    const distanceJump = calculateDistance(previousPoint, currentPoint);

    // Check if we should start a new route
    const shouldStartNewRoute =
      timeGap > finalConfig.maxTimeGap ||
      distanceJump > finalConfig.maxDistanceJump ||
      splitPoints.has(i - 1); // Split at detected stop periods

    if (shouldStartNewRoute) {
      // Finish current route if it meets requirements
      if (isValidRoute(currentRoute, finalConfig)) {
        const distance = calculateRouteDistance(currentRoute);
        const duration = calculateRouteDuration(currentRoute);
        const displacement = calculateDisplacement(currentRoute);
        const maxSpeed = calculateMaxSpeed(currentRoute);

        routes.push({
          id: `route_${routeIndex}_${Date.now()}`,
          points: currentRoute,
          startTime: currentRoute[0].timestamp,
          endTime: currentRoute[currentRoute.length - 1].timestamp,
          distance,
          duration,
          averageSpeed: calculateAverageSpeed(distance, duration),
          displacement,
          efficiency: distance > 0 ? displacement / distance : 0,
          maxSpeed,
          stationaryTime: 0, // Simplified - no complex stationary analysis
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
  if (isValidRoute(currentRoute, finalConfig)) {
    const distance = calculateRouteDistance(currentRoute);
    const duration = calculateRouteDuration(currentRoute);
    const displacement = calculateDisplacement(currentRoute);
    const maxSpeed = calculateMaxSpeed(currentRoute);

    routes.push({
      id: `route_${routeIndex}_${Date.now()}`,
      points: currentRoute,
      startTime: currentRoute[0].timestamp,
      endTime: currentRoute[currentRoute.length - 1].timestamp,
      distance,
      duration,
      averageSpeed: calculateAverageSpeed(distance, duration),
      displacement,
      efficiency: distance > 0 ? displacement / distance : 0,
      maxSpeed,
      stationaryTime: 0, // Simplified - no complex stationary analysis
      color: generateRouteColor(routeIndex),
    });
  }

  return routes;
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
 * Format efficiency as percentage
 */
export function formatEfficiency(efficiency: number): string {
  return `${Math.round(efficiency * 100)}%`;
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
      totalDisplacement: 0,
      averageEfficiency: 0,
    };
  }

  const totalDistance = routes.reduce((sum, route) => sum + route.distance, 0);
  const totalDuration = routes.reduce((sum, route) => sum + route.duration, 0);
  const totalDisplacement = routes.reduce(
    (sum, route) => sum + route.displacement,
    0,
  );
  const averageSpeed =
    totalDuration > 0 ? totalDistance / (totalDuration / 60) : 0;
  const averageEfficiency =
    routes.reduce((sum, route) => sum + route.efficiency, 0) / routes.length;

  return {
    totalRoutes: routes.length,
    totalDistance: Math.round(totalDistance * 100) / 100,
    totalDuration: Math.round(totalDuration),
    averageSpeed: Math.round(averageSpeed * 100) / 100,
    totalDisplacement: Math.round(totalDisplacement * 100) / 100,
    averageEfficiency: Math.round(averageEfficiency * 100) / 100,
  };
}

/**
 * Route summary statistics interface
 */
export interface RoutesSummary {
  totalRoutes: number;
  totalDistance: number;
  totalDuration: number;
  averageSpeed: number;
  totalDisplacement: number;
  averageEfficiency: number;
}

/**
 * Generate Google Maps URL for a route
 */
export function generateGoogleMapsUrl(route: {
  points: LocationPoint[];
}): string {
  if (!route.points || route.points.length === 0) {
    return "";
  }

  const startPoint = route.points[0];
  const endPoint = route.points[route.points.length - 1];

  // For routes with many points, we'll use waypoints for a more accurate representation
  // Google Maps supports up to 25 waypoints, so we'll sample points if needed
  const maxWaypoints = 23; // Leave room for start and end
  let waypoints: LocationPoint[] = [];

  if (route.points.length > 2) {
    const middlePoints = route.points.slice(1, -1);

    if (middlePoints.length <= maxWaypoints) {
      waypoints = middlePoints;
    } else {
      // Sample waypoints evenly across the route
      const step = Math.floor(middlePoints.length / maxWaypoints);
      for (let i = 0; i < middlePoints.length; i += step) {
        waypoints.push(middlePoints[i]);
      }
      // Ensure we don't exceed the limit
      waypoints = waypoints.slice(0, maxWaypoints);
    }
  }

  // Build the Google Maps URL
  const baseUrl = "https://www.google.com/maps/dir/";

  // Start point
  let url = `${baseUrl}${startPoint.lat},${startPoint.lng}`;

  // Add waypoints
  for (const waypoint of waypoints) {
    url += `/${waypoint.lat},${waypoint.lng}`;
  }

  // End point
  url += `/${endPoint.lat},${endPoint.lng}`;

  // Add parameters for driving directions
  url += "/?travelmode=driving";

  return url;
}

/**
 * Generate Google Maps URL for a SavedRoute
 */
export function generateGoogleMapsUrlFromSavedRoute(
  savedRoute: SavedRoute,
): string {
  try {
    const locationData: LocationPoint[] = JSON.parse(savedRoute.locationData);

    if (!locationData || locationData.length === 0) {
      return "";
    }

    const startPoint = locationData[0];
    const endPoint = locationData[locationData.length - 1];

    // For routes with many points, we'll use waypoints for a more accurate representation
    // Google Maps supports up to 25 waypoints, so we'll sample points if needed
    const maxWaypoints = 23; // Leave room for start and end
    let waypoints: LocationPoint[] = [];

    if (locationData.length > 2) {
      const middlePoints = locationData.slice(1, -1);

      if (middlePoints.length <= maxWaypoints) {
        waypoints = middlePoints;
      } else {
        // Sample waypoints evenly across the route
        const step = Math.floor(middlePoints.length / maxWaypoints);
        for (let i = 0; i < middlePoints.length; i += step) {
          waypoints.push(middlePoints[i]);
        }
        // Ensure we don't exceed the limit
        waypoints = waypoints.slice(0, maxWaypoints);
      }
    }

    // Build the Google Maps URL
    const baseUrl = "https://www.google.com/maps/dir/";

    // Start point
    let url = `${baseUrl}${startPoint.lat},${startPoint.lng}`;

    // Add waypoints
    for (const waypoint of waypoints) {
      url += `/${waypoint.lat},${waypoint.lng}`;
    }

    // End point
    url += `/${endPoint.lat},${endPoint.lng}`;

    // Add parameters for driving directions
    url += "/?travelmode=driving";

    return url;
  } catch (error) {
    console.error("Error generating Google Maps URL from SavedRoute:", error);
    return "";
  }
}
