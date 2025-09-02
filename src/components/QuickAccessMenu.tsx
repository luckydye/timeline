import type React from "react";
import { useState, useMemo } from "react";
import type { LocationPoint } from "../types";
import type { DetectedRoute } from "../utils/routeUtils";

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
  badge?: number | string;
}

interface QuickAccessMenuProps {
  locationData: LocationPoint[];
  selectedRoute?: DetectedRoute | null;
  hasUnsavedData?: boolean;
  isLoading?: boolean;
  onSaveRoute?: (route: DetectedRoute) => void;
  onExportData?: () => void;
  onClearData?: () => void;
  onFocusOnRoute?: () => void;
  onShareLocation?: () => void;
  className?: string;
}

export const QuickAccessMenu: React.FC<QuickAccessMenuProps> = ({
  locationData,
  selectedRoute,
  hasUnsavedData = false,
  isLoading = false,
  onSaveRoute,
  onExportData,
  onClearData,
  onFocusOnRoute,
  onShareLocation,
  className = "",
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Context-aware actions based on current app state
  const actions = useMemo(() => {
    const quickActions: QuickAction[] = [];

    // Save current route (when a route is selected)
    if (selectedRoute && onSaveRoute) {
      quickActions.push({
        id: "save-route",
        label: "Save Route",
        icon: (
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        ),
        onClick: () => onSaveRoute(selectedRoute),
        variant: "primary",
      });
    }

    // Focus on selected route
    if (selectedRoute && onFocusOnRoute) {
      quickActions.push({
        id: "focus-route",
        label: "Center on Route",
        icon: (
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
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
        ),
        onClick: onFocusOnRoute,
        variant: "secondary",
      });
    }

    // Share current location (when location data is available)
    if (locationData.length > 0 && onShareLocation) {
      quickActions.push({
        id: "share-location",
        label: "Share",
        icon: (
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z"
            />
          </svg>
        ),
        onClick: onShareLocation,
        variant: "secondary",
      });
    }

    // Export data (when data is available)
    if (locationData.length > 0 && onExportData) {
      quickActions.push({
        id: "export-data",
        label: "Export",
        icon: (
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
        ),
        onClick: onExportData,
        variant: "secondary",
        badge: hasUnsavedData ? "!" : undefined,
      });
    }

    // Clear data (when data is available and not loading)
    if (locationData.length > 0 && onClearData && !isLoading) {
      quickActions.push({
        id: "clear-data",
        label: "Clear",
        icon: (
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        ),
        onClick: onClearData,
        variant: "danger",
      });
    }

    return quickActions;
  }, [
    locationData,
    selectedRoute,
    hasUnsavedData,
    isLoading,
    onSaveRoute,
    onExportData,
    onClearData,
    onFocusOnRoute,
    onShareLocation,
  ]);

  if (actions.length === 0) {
    return null;
  }

  const visibleActions = isExpanded ? actions : actions.slice(0, 3);
  const hasMoreActions = actions.length > 3;

  return (
    <div
      className={`fixed bottom-20 left-0 right-0 z-30 px-4 pointer-events-none transition-all duration-300 quick-access-slide-in ${className} ${
        isExpanded ? "mb-2" : ""
      }`}
    >
      <div className="flex justify-center">
        <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-full shadow-lg pointer-events-auto transform hover:scale-105 transition-all duration-200 quick-access-float">
          <div
            className={`flex items-center px-2 py-2 gap-1 transition-all duration-300 ${
              isExpanded ? "px-3 py-3" : ""
            }`}
          >
            {/* Action Buttons */}
            {visibleActions.map((action) => {
              const baseClasses =
                "relative flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md transform quick-action-button";

              const variantClasses = {
                primary:
                  "bg-blue-600 hover:bg-blue-700 text-white shadow-sm hover:shadow-blue-200",
                secondary:
                  "bg-gray-100 hover:bg-gray-200 text-gray-700 hover:shadow-gray-200",
                danger:
                  "bg-red-50 hover:bg-red-100 text-red-600 hover:shadow-red-100",
              };

              return (
                <button
                  key={action.id}
                  onClick={action.onClick}
                  disabled={action.disabled}
                  className={`${baseClasses} ${variantClasses[action.variant || "secondary"]}`}
                  title={action.label}
                  aria-label={action.label}
                >
                  {action.icon}

                  {/* Badge */}
                  {action.badge && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center w-4 h-4 text-xs font-bold text-white bg-red-500 rounded-full">
                      {action.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Expand/Collapse Button */}
            {hasMoreActions && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex items-center justify-center w-8 h-8 ml-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-all duration-200 transform hover:scale-110"
                title={isExpanded ? "Show less" : "Show more"}
                aria-label={
                  isExpanded ? "Show less actions" : "Show more actions"
                }
              >
                <svg
                  className={`w-4 h-4 transition-transform duration-300 ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            )}
          </div>

          {/* Loading State Overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Action Labels (for expanded state) */}
      {isExpanded && (
        <div className="flex justify-center mt-2 animate-fade-in">
          <div className="flex gap-6 text-xs text-gray-600 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full border border-gray-200 shadow-sm">
            {actions.map((action) => (
              <span
                key={`label-${action.id}`}
                className="text-center whitespace-nowrap"
              >
                {action.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
