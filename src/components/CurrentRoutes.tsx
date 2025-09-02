import type React from "react";
import { useMemo, useState } from "react";
import type { LocationPoint } from "../types";
import {
  detectRoutes,
  getRoutesSummary,
  formatTime,
  formatDistance,
  formatDuration,
  formatSpeed,
  type DetectedRoute,
} from "../utils/routeUtils";

interface CurrentRoutesProps {
  locationData: LocationPoint[];
  onRouteSelect?: (route: DetectedRoute | null) => void;
  selectedRoute?: DetectedRoute | null;
  highlightedRoute?: DetectedRoute | null;
  className?: string;
}

/**
 * Component to display current location data split into detected routes
 * Shows route analysis with time gaps and allows route selection
 */
export const CurrentRoutes: React.FC<CurrentRoutesProps> = ({
  locationData,
  onRouteSelect,
  selectedRoute,
  highlightedRoute,
  className = "",
}) => {
  const [showAllRoutes, setShowAllRoutes] = useState(false);

  // Detect routes from current location data
  const detectedRoutes = useMemo(() => {
    return detectRoutes(locationData);
  }, [locationData]);

  // Calculate summary statistics
  const summary = useMemo(() => {
    return getRoutesSummary(detectedRoutes);
  }, [detectedRoutes]);

  // Handle route selection
  const handleRouteSelect = (route: DetectedRoute) => {
    if (onRouteSelect) {
      // If same route is clicked, deselect it
      if (selectedRoute?.id === route.id) {
        onRouteSelect(null);
      } else {
        onRouteSelect(route);
      }
    }
  };

  // Show only first 3 routes by default, unless "show all" is toggled
  const displayRoutes = showAllRoutes
    ? detectedRoutes
    : detectedRoutes.slice(0, 3);

  if (locationData.length === 0) {
    return null;
  }

  return (
    <div className={`p-4 space-y-4 ${className}`}>
      {/* Loaded Route Indicator */}
      {highlightedRoute && highlightedRoute.id.includes("loaded_") && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <svg
                className="w-4 h-4 text-green-600"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <h4 className="text-sm font-semibold text-green-900">
                  Saved Route Loaded
                </h4>
                <p className="text-xs text-green-700">
                  {formatDistance(highlightedRoute.distance)} •{" "}
                  {formatDuration(highlightedRoute.duration)} •{" "}
                  {formatSpeed(highlightedRoute.averageSpeed)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onRouteSelect && onRouteSelect(null)}
              className="text-green-600 hover:text-green-800 hover:bg-green-100 p-1 rounded transition-colors"
              aria-label="Clear loaded route"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Header with Summary */}
      <div className="border-b border-gray-200 pb-3">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-lg font-semibold text-gray-900">
            Current Routes
          </h3>
          {detectedRoutes.length > 0 && (
            <span className="text-sm text-gray-500">
              {detectedRoutes.length} route
              {detectedRoutes.length !== 1 ? "s" : ""} detected
            </span>
          )}
        </div>

        {/* Summary Stats */}
        {summary.totalRoutes > 0 && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <span className="text-gray-600">Total Distance:</span>
                <span className="font-medium text-gray-900">
                  {formatDistance(summary.totalDistance)}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="text-gray-600">Total Time:</span>
                <span className="font-medium text-gray-900">
                  {formatDuration(summary.totalDuration)}
                </span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                <span className="text-gray-600">Avg Speed:</span>
                <span className="font-medium text-gray-900">
                  {formatSpeed(summary.averageSpeed)}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
                <span className="text-gray-600">Data Points:</span>
                <span className="font-medium text-gray-900">
                  {locationData.length}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* No Routes Detected */}
      {detectedRoutes.length === 0 && (
        <div className="text-center py-6 text-gray-500">
          <div className="mb-4">
            <svg
              className="w-10 h-10 mx-auto text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m-6 3v10"
              />
            </svg>
          </div>
          <p className="text-sm">No distinct routes detected</p>
          <p className="text-xs text-gray-400 mt-1">
            Routes are separated by time gaps or distance jumps
          </p>
        </div>
      )}

      {/* Routes List */}
      {detectedRoutes.length > 0 && (
        <div className="space-y-3">
          {displayRoutes.map((route, index) => (
            <RouteCard
              key={route.id}
              route={route}
              index={index}
              isSelected={selectedRoute?.id === route.id}
              onClick={() => handleRouteSelect(route)}
            />
          ))}

          {/* Show More/Less Button */}
          {detectedRoutes.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllRoutes(!showAllRoutes)}
              className="w-full py-2 px-4 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors border border-blue-200 hover:border-blue-300"
            >
              {showAllRoutes
                ? `Show Less (hiding ${detectedRoutes.length - 3} routes)`
                : `Show All ${detectedRoutes.length} Routes`}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Individual route card component
 */
interface RouteCardProps {
  route: DetectedRoute;
  index: number;
  isSelected: boolean;
  onClick: () => void;
}

const RouteCard: React.FC<RouteCardProps> = ({
  route,
  index,
  isSelected,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border rounded-lg p-4 cursor-pointer transition-all w-full text-left ${
        isSelected
          ? "border-blue-500 bg-blue-50 shadow-md"
          : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
      }`}
    >
      {/* Route Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-3">
          {/* Color indicator */}
          <div
            className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
            style={{ backgroundColor: route.color }}
          />
          <div>
            <h4 className="font-medium text-gray-900">Route {index + 1}</h4>
            <p className="text-xs text-gray-500">
              {formatTime(route.startTime)} - {formatTime(route.endTime)}
            </p>
          </div>
        </div>

        {/* Selection indicator */}
        {isSelected && (
          <div className="text-blue-600">
            <svg
              className="w-5 h-5"
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Route Stats */}
      <div className="grid grid-cols-3 gap-3 text-sm">
        <div className="text-center">
          <div className="text-xs text-gray-500 mb-1">Distance</div>
          <div className="font-medium text-gray-900">
            {formatDistance(route.distance)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-500 mb-1">Duration</div>
          <div className="font-medium text-gray-900">
            {formatDuration(route.duration)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-xs text-gray-500 mb-1">Avg Speed</div>
          <div className="font-medium text-gray-900">
            {formatSpeed(route.averageSpeed)}
          </div>
        </div>
      </div>

      {/* Points count */}
      <div className="mt-3 pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{route.points.length} data points</span>
          <span>
            {isSelected ? "Click to deselect" : "Click to highlight on map"}
          </span>
        </div>
      </div>
    </button>
  );
};
