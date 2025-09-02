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
  formatEfficiency,
  type DetectedRoute,
} from "../utils/routeUtils";

/**
 * Individual route card component
 */
interface RouteCardProps {
  route: DetectedRoute;
  index: number;
  isSelected: boolean;
  onClick: () => void;
}

export const RouteCard: React.FC<RouteCardProps> = ({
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
      <div className="grid grid-cols-3 gap-3 text-sm mb-3">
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

      {/* Points count and status */}
      <div className="pt-3 border-t border-gray-100">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{route.points.length} GPS points</span>
          <span>
            {isSelected ? "Click to deselect" : "Click to highlight on map"}
          </span>
        </div>
      </div>
    </button>
  );
};
