import React, { useState, useId } from "react";
import { useSavedRoutes } from "../hooks/useSavedRoutes";
import { CurrentRoutes } from "./CurrentRoutes";
import type { SavedRoute, LocationPoint } from "../types";
import type { DetectedRoute } from "../utils/routeUtils";
import {
  generateRouteName,
  generateRouteDescription,
  formatDistance,
  formatDuration,
  formatSpeed,
  formatTime,
} from "../utils/routeUtils";

interface SavedRoutesProps {
  currentLocationData?: LocationPoint[];
  highlightedRoute?: DetectedRoute | null;
  onLoadRoute?: (
    locationData: LocationPoint[],
    savedRoute?: SavedRoute,
  ) => void;
  onRouteHighlight?: (route: DetectedRoute | null) => void;
  className?: string;
}

// Helper function to check if a saved route is currently loaded/highlighted
const isRouteCurrentlyLoaded = (
  savedRoute: SavedRoute,
  highlightedRoute: DetectedRoute | null,
): boolean => {
  if (!highlightedRoute) return false;

  // Check if the highlighted route was loaded from this saved route
  return highlightedRoute.id.includes(savedRoute.id);
};

/**
 * Component for managing saved favorite routes
 * Allows users to save current routes, view saved routes, and load them back
 */
export const SavedRoutes: React.FC<SavedRoutesProps> = ({
  currentLocationData,
  highlightedRoute,
  onLoadRoute,
  onRouteHighlight,
  className = "",
}) => {
  const nameId = useId();
  const descriptionId = useId();
  const {
    savedRoutes,
    isLoading,
    error,
    saveRoute,
    deleteRoute,
    updateRoute,
    getRouteLocationData,
    clearError,
  } = useSavedRoutes();

  const [editingRoute, setEditingRoute] = useState<SavedRoute | null>(null);
  const [selectedCurrentRoute, setSelectedCurrentRoute] =
    useState<DetectedRoute | null>(null);
  const [saveForm, setSaveForm] = useState({ name: "", description: "" });
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  // Handle saving current route
  const handleSaveCurrentRoute = async () => {
    if (!currentLocationData || currentLocationData.length === 0) {
      return;
    }

    try {
      // Use highlighted route data if available, otherwise use current location data
      const routeData = highlightedRoute
        ? highlightedRoute.points
        : currentLocationData;
      if (routeData && routeData.length > 0) {
        await saveRoute(saveForm.name, routeData, saveForm.description);
        setSaveForm({ name: "", description: "" });
        setSaveSuccess(`Route "${saveForm.name}" saved successfully!`);
        setTimeout(() => setSaveSuccess(null), 3000); // Clear success message after 3 seconds
        // Clear highlighted route after saving
        if (onRouteHighlight && highlightedRoute) {
          onRouteHighlight(null);
        }
      }
    } catch {
      // Error is handled by the hook
    }
  };

  // Handle loading a saved route
  const handleLoadRoute = (route: SavedRoute) => {
    const locationData = getRouteLocationData(route);
    if (locationData.length > 0 && onLoadRoute) {
      onLoadRoute(locationData, route);
    }
  };

  // Handle updating route details
  const handleUpdateRoute = async (
    route: SavedRoute,
    updates: { name: string; description?: string },
  ) => {
    try {
      await updateRoute(route.id, updates);
      setEditingRoute(null);
    } catch {
      // Error is handled by the hook
    }
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Format distance for display
  const formatDistance = (distance?: number) => {
    if (!distance) return "Unknown";
    return distance < 1
      ? `${Math.round(distance * 1000)}m`
      : `${distance.toFixed(1)}km`;
  };

  // Format duration for display
  const formatDuration = (duration?: number) => {
    if (!duration) return "Unknown";
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    if (hours > 0) {
      return `${hours}h ${Math.round(minutes)}m`;
    }
    return `${Math.round(minutes)}m`;
  };

  // Handle current route selection for highlighting
  const handleCurrentRouteSelect = (route: DetectedRoute | null) => {
    setSelectedCurrentRoute(route);
    if (onRouteHighlight) {
      onRouteHighlight(route);
    }
  };

  // Helper function to check if a saved route is similar to the highlighted route
  const isSimilarToHighlighted = (savedRoute: SavedRoute): boolean => {
    if (!highlightedRoute) return false;

    const savedLocationData = getRouteLocationData(savedRoute);
    if (savedLocationData.length === 0 || highlightedRoute.points.length === 0)
      return false;

    const savedStart = savedLocationData[0];
    const savedEnd = savedLocationData[savedLocationData.length - 1];
    const highlightedStart = highlightedRoute.points[0];
    const highlightedEnd =
      highlightedRoute.points[highlightedRoute.points.length - 1];

    // Check if start and end points are very close (within 100m)
    const startDistance =
      Math.abs(savedStart.lat - highlightedStart.lat) +
      Math.abs(savedStart.lng - highlightedStart.lng);
    const endDistance =
      Math.abs(savedEnd.lat - highlightedEnd.lat) +
      Math.abs(savedEnd.lng - highlightedEnd.lng);
    const distanceDiff = Math.abs(
      (savedRoute.distance || 0) - highlightedRoute.distance,
    );

    return startDistance < 0.001 && endDistance < 0.001 && distanceDiff < 0.5; // Within 100m and 0.5km
  };

  // Handle saving the highlighted route
  const handleSaveHighlightedRoute = () => {
    if (highlightedRoute) {
      setSaveForm({
        name: generateRouteName(highlightedRoute),
        description: generateRouteDescription(highlightedRoute),
      });
      handleSaveCurrentRoute();
    }
  };

  return (
    <div className={`p-4 space-y-6 ${className}`}>
      {/* Success Message */}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded-lg text-sm flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg
              className="w-4 h-4"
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
            <span>{saveSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveSuccess(null)}
            className="text-green-600 hover:text-green-800 ml-2"
            aria-label="Close success message"
          >
            ×
          </button>
        </div>
      )}

      {/* Current Routes Section */}
      {currentLocationData && currentLocationData.length > 0 && (
        <CurrentRoutes
          locationData={currentLocationData}
          onRouteSelect={handleCurrentRouteSelect}
          selectedRoute={selectedCurrentRoute}
          highlightedRoute={highlightedRoute}
        />
      )}

      {/* Header with Save Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saved Routes</h2>
          <p className="text-sm text-gray-600">
            {savedRoutes.length} route{savedRoutes.length !== 1 ? "s" : ""}{" "}
            saved
          </p>
        </div>

        {currentLocationData &&
          currentLocationData.length > 0 &&
          !highlightedRoute && (
            <button
              type="button"
              onClick={() => handleSaveCurrentRoute()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              Save Current Route
            </button>
          )}
      </div>

      {/* Error Messages */}
      {(error || localError) && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-lg text-sm flex items-center justify-between">
          <span>{error || localError}</span>
          <button
            type="button"
            onClick={() => {
              if (error) clearError();
              if (localError) setLocalError(null);
            }}
            className="text-red-600 hover:text-red-800 ml-2"
            aria-label="Close error message"
          >
            ×
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-2 text-sm text-gray-600">Loading routes...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && savedRoutes.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <div className="mb-4">
            <svg
              className="w-12 h-12 mx-auto text-gray-300"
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
          <p className="text-sm">No saved routes yet</p>
          <p className="text-xs text-gray-400 mt-1">
            Load some location data and save your favorite routes
          </p>
        </div>
      )}

      {/* Save Highlighted Route Button */}
      {highlightedRoute && (
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <div
                  className="w-3 h-3 rounded-full border border-white"
                  style={{ backgroundColor: highlightedRoute.color }}
                />
                <h3 className="text-sm font-semibold text-blue-900">
                  Selected Route
                </h3>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-blue-700">
                <div className="text-center">
                  <div className="font-medium">
                    {formatDistance(highlightedRoute.distance)}
                  </div>
                  <div className="text-blue-500">Distance</div>
                </div>
                <div className="text-center">
                  <div className="font-medium">
                    {formatDuration(highlightedRoute.duration)}
                  </div>
                  <div className="text-blue-500">Duration</div>
                </div>
                <div className="text-center">
                  <div className="font-medium">
                    {formatSpeed(highlightedRoute.averageSpeed)}
                  </div>
                  <div className="text-blue-500">Speed</div>
                </div>
              </div>
              <p className="text-xs text-blue-600 mt-2">
                {formatTime(highlightedRoute.startTime)} -{" "}
                {formatTime(highlightedRoute.endTime)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveHighlightedRoute}
              disabled={isLoading}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-sm font-medium flex items-center space-x-2 shadow-sm hover:shadow-md"
            >
              {isLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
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
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              )}
              <span>{isLoading ? "Saving..." : "Save Route"}</span>
            </button>
          </div>
        </div>
      )}

      {/* Routes List */}
      {!isLoading && savedRoutes.length > 0 && (
        <div className="space-y-3">
          {savedRoutes.map((route) => (
            <div
              key={route.id}
              className={`bg-white border rounded-lg p-4 transition-colors ${
                isRouteCurrentlyLoaded(route, highlightedRoute)
                  ? "border-green-400 bg-green-50"
                  : isSimilarToHighlighted(route)
                    ? "border-yellow-300 bg-yellow-50"
                    : "border-gray-200 hover:border-gray-300"
              }`}
            >
              {editingRoute?.id === route.id ? (
                <EditRouteForm
                  route={route}
                  onSave={(updates) => handleUpdateRoute(route, updates)}
                  onCancel={() => setEditingRoute(null)}
                />
              ) : (
                <div className="space-y-3">
                  {/* Currently Loaded Route Indicator */}
                  {isRouteCurrentlyLoaded(route, highlightedRoute) && (
                    <div className="flex items-center space-x-2 text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                      <svg
                        className="w-3 h-3"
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
                      <span>Currently loaded on map</span>
                    </div>
                  )}
                  {/* Similar Route Indicator */}
                  {!isRouteCurrentlyLoaded(route, highlightedRoute) &&
                    isSimilarToHighlighted(route) && (
                      <div className="flex items-center space-x-2 text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                        <svg
                          className="w-3 h-3"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                        <span>Similar to highlighted route</span>
                      </div>
                    )}
                  {/* Route Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate">
                        {route.name}
                      </h3>
                      {route.description && (
                        <p className="text-sm text-gray-600 mt-1">
                          {route.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 ml-2">
                      <button
                        type="button"
                        onClick={() => setEditingRoute(route)}
                        className="text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label="Edit route"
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
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                          />
                        </svg>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRoute(route.id)}
                        className="text-red-400 hover:text-red-600 transition-colors"
                        aria-label="Delete route"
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
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Route Stats */}
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <div className="flex items-center space-x-1">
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
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>{formatDistance(route.distance)}</span>
                    </div>
                    <div className="flex items-center space-x-1">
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
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span>{formatDuration(route.duration)}</span>
                    </div>
                    <div className="text-xs">{formatDate(route.createdAt)}</div>
                  </div>

                  {/* Load Button */}
                  <button
                    type="button"
                    onClick={() => handleLoadRoute(route)}
                    className={`w-full py-2 px-4 rounded-lg transition-colors text-sm font-medium ${
                      isRouteCurrentlyLoaded(route, highlightedRoute)
                        ? "bg-green-100 border border-green-300 text-green-700 cursor-default"
                        : "bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700"
                    }`}
                    disabled={isRouteCurrentlyLoaded(route, highlightedRoute)}
                  >
                    {isRouteCurrentlyLoaded(route, highlightedRoute)
                      ? "Currently Loaded"
                      : "Load Route"}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Component for editing route details
 */
interface EditRouteFormProps {
  route: SavedRoute;
  onSave: (updates: { name: string; description?: string }) => void;
  onCancel: () => void;
}

const EditRouteForm: React.FC<EditRouteFormProps> = ({
  route,
  onSave,
  onCancel,
}) => {
  const [name, setName] = useState(route.name);
  const [description, setDescription] = useState(route.description || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave({
        name: name.trim(),
        description: description.trim() || undefined,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          placeholder="Route name"
        />
      </div>
      <div>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          placeholder="Route description"
          rows={2}
        />
      </div>
      <div className="flex justify-end space-x-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1 text-gray-600 border border-gray-300 rounded hover:bg-gray-50 transition-colors text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!name.trim()}
          className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
        >
          Save
        </button>
      </div>
    </form>
  );
};
