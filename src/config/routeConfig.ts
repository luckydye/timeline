/**
 * Route filtering configuration
 */
export const ROUTE_FILTER_CONFIG = {
	/**
	 * Minimum efficiency threshold for displaying routes (0.1 = 10%)
	 * Routes below this threshold are typically GPS drift, stationary periods,
	 * or very inefficient routes that don't represent meaningful journeys
	 */
	MIN_EFFICIENCY: 0.2,
};

/**
 * Determines if a route should be displayed based on its efficiency
 */
export function shouldDisplayRoute(efficiency: number): boolean {
	return efficiency >= ROUTE_FILTER_CONFIG.MIN_EFFICIENCY;
}
