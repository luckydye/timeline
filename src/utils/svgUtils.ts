import type { LocationPoint } from "../types";

interface SVGDimensions {
  width: number;
  height: number;
  padding: number;
}

interface RouteVisualizationOptions {
  dimensions?: SVGDimensions;
  strokeWidth?: number;
  startColor?: string;
  endColor?: string;
}

const DEFAULT_DIMENSIONS: SVGDimensions = {
  width: 80,
  height: 40,
  padding: 4,
};

const DEFAULT_OPTIONS: Required<RouteVisualizationOptions> = {
  dimensions: DEFAULT_DIMENSIONS,
  strokeWidth: 1.5,
  startColor: "#10b981", // green-500
  endColor: "#ef4444", // red-500
};

/**
 * Calculates the bounding box for a set of GPS coordinates
 */
function calculateBounds(points: LocationPoint[]) {
  if (points.length === 0) {
    return { minLat: 0, maxLat: 0, minLng: 0, maxLng: 0 };
  }

  let minLat = points[0].lat;
  let maxLat = points[0].lat;
  let minLng = points[0].lng;
  let maxLng = points[0].lng;

  for (const point of points) {
    minLat = Math.min(minLat, point.lat);
    maxLat = Math.max(maxLat, point.lat);
    minLng = Math.min(minLng, point.lng);
    maxLng = Math.max(maxLng, point.lng);
  }

  return { minLat, maxLat, minLng, maxLng };
}

/**
 * Converts GPS coordinates to SVG coordinates within the given dimensions
 */
function projectToSVG(
  lat: number,
  lng: number,
  bounds: ReturnType<typeof calculateBounds>,
  dimensions: SVGDimensions,
) {
  const { minLat, maxLat, minLng, maxLng } = bounds;
  const { width, height, padding } = dimensions;

  // Handle edge case where all points are the same
  const latRange = maxLat - minLat || 0.001;
  const lngRange = maxLng - minLng || 0.001;

  // Convert to 0-1 range, then to SVG coordinates
  const x = padding + ((lng - minLng) / lngRange) * (width - 2 * padding);
  const y = padding + ((maxLat - lat) / latRange) * (height - 2 * padding); // Flip Y axis

  return { x, y };
}

/**
 * Simplifies the route by removing redundant points to improve performance
 */
function simplifyRoute(
  points: LocationPoint[],
  maxPoints: number = 20,
): LocationPoint[] {
  if (points.length <= maxPoints) {
    return points;
  }

  const step = Math.floor(points.length / maxPoints);
  const simplified: LocationPoint[] = [];

  // Always include first point
  simplified.push(points[0]);

  // Sample points at regular intervals
  for (let i = step; i < points.length - step; i += step) {
    simplified.push(points[i]);
  }

  // Always include last point
  if (points.length > 1) {
    simplified.push(points[points.length - 1]);
  }

  return simplified;
}

/**
 * Generates SVG path data for a route
 */
function generateSVGPath(
  points: LocationPoint[],
  bounds: ReturnType<typeof calculateBounds>,
  dimensions: SVGDimensions,
): string {
  if (points.length === 0) return "";

  const svgPoints = points.map((point) =>
    projectToSVG(point.lat, point.lng, bounds, dimensions),
  );

  // Start with moveTo command
  let path = `M ${svgPoints[0].x.toFixed(2)} ${svgPoints[0].y.toFixed(2)}`;

  // Add line commands for remaining points
  for (let i = 1; i < svgPoints.length; i++) {
    path += ` L ${svgPoints[i].x.toFixed(2)} ${svgPoints[i].y.toFixed(2)}`;
  }

  return path;
}

/**
 * Generates a complete SVG string for visualizing a route
 */
export function generateRouteSVG(
  points: LocationPoint[],
  routeColor: string,
  options: RouteVisualizationOptions = {},
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const { dimensions, strokeWidth, showStartEnd, startColor, endColor } = opts;
  const { width, height } = dimensions;

  if (points.length === 0) {
    // Return empty state SVG
    return `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
        <text x="${width / 2}" y="${height / 2}" text-anchor="middle" dominant-baseline="central"
              fill="#9ca3af" font-size="8" font-family="system-ui">No route</text>
      </svg>
    `.trim();
  }

  // Simplify route for better performance
  const simplifiedPoints = simplifyRoute(points, 25);
  const bounds = calculateBounds(simplifiedPoints);
  const pathData = generateSVGPath(simplifiedPoints, bounds, dimensions);

  // Calculate start and end positions for markers
  const startPos = projectToSVG(
    simplifiedPoints[0].lat,
    simplifiedPoints[0].lng,
    bounds,
    dimensions,
  );
  const endPos = projectToSVG(
    simplifiedPoints[simplifiedPoints.length - 1].lat,
    simplifiedPoints[simplifiedPoints.length - 1].lng,
    bounds,
    dimensions,
  );

  const svg = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
      <!-- Route path -->
      <path d="${pathData}"
            fill="none"
            stroke="${routeColor}"
            stroke-width="${strokeWidth}"
            stroke-linecap="round"
            stroke-linejoin="round"
            opacity="0.8"/>
    </svg>
  `.trim();

  return svg;
}

/**
 * Generates a data URL for the route SVG (useful for img src)
 */
export function generateRouteSVGDataURL(
  points: LocationPoint[],
  routeColor: string,
  options?: RouteVisualizationOptions,
): string {
  const svgString = generateRouteSVG(points, routeColor, options);
  const encodedSvg = encodeURIComponent(svgString);
  return `data:image/svg+xml,${encodedSvg}`;
}

/**
 * Creates a React-compatible SVG element (returns JSX-ready props)
 */
export function generateRouteSVGProps(
  points: LocationPoint[],
  routeColor: string,
  options: RouteVisualizationOptions = {},
): {
  width: number;
  height: number;
  viewBox: string;
  dangerouslySetInnerHTML: { __html: string };
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const { dimensions, strokeWidth, showStartEnd, startColor, endColor } = opts;
  const { width, height } = dimensions;

  if (points.length === 0) {
    return {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      dangerouslySetInnerHTML: {
        __html: `
          <text x="${width / 2}" y="${height / 2}" text-anchor="middle" dominant-baseline="central"
                fill="#9ca3af" font-size="8" font-family="system-ui">No route</text>
        `,
      },
    };
  }

  const simplifiedPoints = simplifyRoute(points, 25);
  const bounds = calculateBounds(simplifiedPoints);
  const pathData = generateSVGPath(simplifiedPoints, bounds, dimensions);

  const startPos = projectToSVG(
    simplifiedPoints[0].lat,
    simplifiedPoints[0].lng,
    bounds,
    dimensions,
  );
  const endPos = projectToSVG(
    simplifiedPoints[simplifiedPoints.length - 1].lat,
    simplifiedPoints[simplifiedPoints.length - 1].lng,
    bounds,
    dimensions,
  );

  const innerHTML = `
    <!-- Route path -->
    <path d="${pathData}"
          fill="none"
          stroke="${routeColor}"
          stroke-width="${strokeWidth}"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity="0.8"/>
  `.trim();

  return {
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    dangerouslySetInnerHTML: { __html: innerHTML },
  };
}
