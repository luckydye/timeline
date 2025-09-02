/**
 * Configuration constants for route detection and filtering
 */

export const ROUTE_FILTER_CONFIG = {
  /**
   * Minimum efficiency threshold for displaying routes (0.1 = 10%)
   * Routes below this threshold are typically GPS drift, stationary periods,
   * or very inefficient routes that don't represent meaningful journeys
   */
  MIN_EFFICIENCY: 0.2,

  /**
   * Efficiency thresholds for route quality indicators
   */
  EFFICIENCY_THRESHOLDS: {
    EXCELLENT: 0.8, // 80%+ - very direct routes
    GOOD: 0.6, // 60%+ - reasonably direct routes
    FAIR: 0.4, // 40%+ - somewhat indirect routes
    POOR: 0.1, // 10%+ - very indirect but valid routes
    // Below 10% - filtered out entirely
  },

  /**
   * Color coding for efficiency levels (optional for future use)
   */
  EFFICIENCY_COLORS: {
    EXCELLENT: "#10b981", // green-500
    GOOD: "#3b82f6", // blue-500
    FAIR: "#f59e0b", // amber-500
    POOR: "#ef4444", // red-500
  },
} as const;

/**
 * Helper function to get efficiency quality level
 */
export function getEfficiencyQuality(
  efficiency: number,
): keyof typeof ROUTE_FILTER_CONFIG.EFFICIENCY_THRESHOLDS {
  const { EFFICIENCY_THRESHOLDS } = ROUTE_FILTER_CONFIG;

  if (efficiency >= EFFICIENCY_THRESHOLDS.EXCELLENT) return "EXCELLENT";
  if (efficiency >= EFFICIENCY_THRESHOLDS.GOOD) return "GOOD";
  if (efficiency >= EFFICIENCY_THRESHOLDS.FAIR) return "FAIR";
  if (efficiency >= EFFICIENCY_THRESHOLDS.POOR) return "POOR";

  throw new Error(`Efficiency ${efficiency} is below minimum threshold`);
}

/**
 * Helper function to get efficiency color
 */
export function getEfficiencyColor(efficiency: number): string {
  const quality = getEfficiencyQuality(efficiency);
  return ROUTE_FILTER_CONFIG.EFFICIENCY_COLORS[quality];
}

/**
 * Helper function to check if a route should be displayed
 */
export function shouldDisplayRoute(efficiency: number): boolean {
  return efficiency >= ROUTE_FILTER_CONFIG.MIN_EFFICIENCY;
}
