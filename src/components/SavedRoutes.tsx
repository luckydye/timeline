import React, { useState, useId } from "react";
import { useSavedRoutes } from "../hooks/useSavedRoutes";
import type { SavedRoute, LocationPoint } from "../types";

interface SavedRoutesProps {
  currentLocationData?: LocationPoint[];
  onLoadRoute?: (locationData: LocationPoint[]) => void;
  className?: string;
}

/**
 * Component for managing saved favorite routes
 * Allows users to save current routes, view saved routes, and load them back
 */
export const SavedRoutes: React.FC<SavedRoutesProps> = ({
  currentLocationData,
  onLoadRoute,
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

  // Handle saving current route
  const handleSaveCurrentRoute = async () => {
    if (!currentLocationData || currentLocationData.length === 0) {
      return;
    }

    try {
      await saveRoute(
        "Route " + Math.floor(Math.random() * 1000),
        currentLocationData,
        "",
      );
    } catch {
      // Error is handled by the hook
    }
  };

  // Handle loading a saved route
  const handleLoadRoute = (route: SavedRoute) => {
    const locationData = getRouteLocationData(route);
    if (locationData.length > 0 && onLoadRoute) {
      onLoadRoute(locationData);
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

  return (
    <div className={`p-4 space-y-4 ${className}`}>
      {/* Header with Save Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saved Routes</h2>
          <p className="text-sm text-gray-600">
            {savedRoutes.length} route{savedRoutes.length !== 1 ? "s" : ""}{" "}
            saved
          </p>
        </div>

        {currentLocationData && currentLocationData.length > 0 && (
          <button
            type="button"
            onClick={() => handleSaveCurrentRoute()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Save Current Route
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded-lg text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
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

      {/* Routes List */}
      {!isLoading && savedRoutes.length > 0 && (
        <div className="space-y-3">
          {savedRoutes.map((route) => (
            <div
              key={route.id}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
            >
              {editingRoute?.id === route.id ? (
                <EditRouteForm
                  route={route}
                  onSave={(updates) => handleUpdateRoute(route, updates)}
                  onCancel={() => setEditingRoute(null)}
                />
              ) : (
                <div className="space-y-3">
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
                    className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 py-2 px-4 rounded-lg transition-colors text-sm font-medium"
                  >
                    Load Route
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
