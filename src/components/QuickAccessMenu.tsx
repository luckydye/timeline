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
    // Focus on selected route
    if (selectedRoute && onClearData) {
      quickActions.push({
        id: "clear-route",
        label: "Clear route",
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
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        ),
        onClick: onClearData,
        variant: "secondary",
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

  return (
    <div
      className={`fixed bottom-12 left-0 right-0 z-50 px-4 pointer-events-none transition-all duration-300 quick-access-slide-in`}
    >
      <div className="flex justify-center">
        <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-full shadow-2xl pointer-events-auto transform hover:scale-105 transition-all duration-200 quick-access-float">
          <div
            className={`flex items-center px-2 py-2 gap-3 transition-all duration-300`}
          >
            {/* Action Buttons */}
            {actions.map((action) => {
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
          </div>

          {/* Loading State Overlay */}
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-full">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
