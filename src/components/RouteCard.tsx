import type React from "react";
import type { DetectedRoute } from "../utils/routeUtils";
import {
  formatTime,
  formatDistance,
  formatDuration,
  formatSpeed,
  generateGoogleMapsUrl,
} from "../utils/routeUtils";
import { generateRouteSVGProps } from "../utils/svgUtils";
import { openPath } from "@tauri-apps/plugin-opener";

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
  // Generate SVG visualization
  const svgProps = generateRouteSVGProps(route.points, route.color, {
    dimensions: { width: 80, height: 48, padding: 4 },
    strokeWidth: 2,
  });

  const handleGoogleMapsClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card selection
    const url = generateGoogleMapsUrl(route);
    if (url) {
      openPath(url);
    }
  };

  return (
    <div
      onClick={onClick}
      className={`border rounded-lg p-3 cursor-pointer transition-all w-full text-left group ${
        isSelected
          ? "border-blue-500 bg-blue-50 shadow-md"
          : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
      }`}
    >
      <div className="flex gap-3">
        {/* Route visualization */}
        <div className="flex-shrink-0">
          <div className="relative">
            <svg {...svgProps} />
          </div>
        </div>

        {/* Route info */}
        <div className="flex-1 min-w-0">
          {/* Header */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <h4 className="font-medium text-sm text-gray-900">
                Route {index + 1}
              </h4>
              {isSelected && (
                <svg
                  className="w-4 h-4 text-blue-600 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGoogleMapsClick}
                className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                title="Open route in Google Maps"
              >
                <svg
                  className="w-3 h-3"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
                Maps
              </button>
              <span className="text-xs text-gray-500">
                Efficiency: {Math.round(route.efficiency * 100)}%
              </span>
            </div>
          </div>

          {/* Stats - compact layout */}
          <div className="grid grid-cols-4 gap-2 text-xs">
            <div>
              <div className="text-gray-500">Dist</div>
              <div className="font-medium text-gray-900 text-sm">
                {formatDistance(route.distance)}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Time</div>
              <div className="font-medium text-gray-900 text-sm">
                {formatDuration(route.duration)}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Speed</div>
              <div className="font-medium text-gray-900 text-sm">
                {formatSpeed(route.averageSpeed)}
              </div>
            </div>
            <div>
              <div className="text-gray-500">Max</div>
              <div className="font-medium text-gray-900 text-sm">
                {formatSpeed(route.maxSpeed)}
              </div>
            </div>
          </div>

          {/* Additional info */}
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
            <div className="flex items-center gap-3 text-xs text-gray-500">
              <div className="text-xs text-gray-500 truncate">
                {formatTime(route.startTime)} → {formatTime(route.endTime)}
              </div>

              {route.stationaryTime > 0 && (
                <span>Stops: {formatDuration(route.stationaryTime)}</span>
              )}
            </div>
            <span className="text-xs text-gray-400">
              {isSelected ? "Selected" : "Click to select"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
