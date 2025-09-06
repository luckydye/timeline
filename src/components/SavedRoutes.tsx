import React, { useState, useId, type PropsWithChildren } from "react";
import { useSavedRoutes } from "../hooks/useSavedRoutes";
import { useFolders } from "../hooks/useFolders";
import { FolderSelector } from "./FolderSelector";
import type { SavedRoute, LocationPoint, RouteFolder } from "../types";
import type { DetectedRoute } from "../utils/routeUtils";
import {
  generateRouteName,
  generateRouteDescription,
  formatDistance,
  formatDuration,
  formatSpeed,
  formatTime,
  generateGoogleMapsUrlFromSavedRoute,
} from "../utils/routeUtils";
import { createPortal } from "react-dom";
import { Portal } from "./Portal";
import { openPath } from "@tauri-apps/plugin-opener";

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
  return highlightedRoute.id.includes(savedRoute.id);
};

/**
 * Component for managing saved favorite routes
 * Displays folders first, then unorganized routes below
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
    getRoutesByFolder,
    moveRouteToFolder,
  } = useSavedRoutes();

  const { folders, updateFolderRouteCount, getFolderById, createFolder } =
    useFolders();

  const [editingRoute, setEditingRoute] = useState<SavedRoute | null>(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveDialogFolderId, setSaveDialogFolderId] = useState<
    string | undefined
  >(undefined);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(),
  );
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderDescription, setNewFolderDescription] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("#3B82F6");

  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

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
    updates: { name: string; description?: string; folderId?: string },
  ) => {
    try {
      await updateRoute(route.id, updates);
      setEditingRoute(null);

      // If folder changed, update folder counts
      if (updates.folderId !== route.folderId) {
        if (route.folderId) {
          const oldFolderRoutes = getRoutesByFolder(route.folderId);
          await updateFolderRouteCount(
            route.folderId,
            oldFolderRoutes.length - 1,
          );
        }
        if (updates.folderId) {
          const newFolderRoutes = getRoutesByFolder(updates.folderId);
          await updateFolderRouteCount(
            updates.folderId,
            newFolderRoutes.length + 1,
          );
        }
      }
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
  const formatDistanceDisplay = (distance?: number) => {
    if (!distance) return "Unknown";
    return distance < 1
      ? `${Math.round(distance * 1000)}m`
      : `${distance.toFixed(1)}km`;
  };

  // Format duration for display
  const formatDurationDisplay = (duration?: number) => {
    if (!duration) return "Unknown";
    const hours = Math.floor(duration / 60);
    const minutes = duration % 60;
    if (hours > 0) {
      return `${hours}h ${Math.round(minutes)}m`;
    }
    return `${Math.round(minutes)}m`;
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

    return startDistance < 0.001 && endDistance < 0.001 && distanceDiff < 0.5;
  };

  // Handle saving the highlighted route
  const handleSaveHighlightedRoute = async (folderId?: string) => {
    if (highlightedRoute) {
      const routeData = highlightedRoute.points;
      if (routeData && routeData.length > 0) {
        const name = generateRouteName(highlightedRoute);
        const description = generateRouteDescription(highlightedRoute);
        try {
          await saveRoute(name, routeData, description, folderId);

          // Update folder route count
          if (folderId) {
            const routesInFolder = getRoutesByFolder(folderId);
            await updateFolderRouteCount(folderId, routesInFolder.length);
          }

          setSaveSuccess(`Route "${name}" saved successfully!`);
          setTimeout(() => setSaveSuccess(null), 3000);
          setShowSaveDialog(false);
          if (onRouteHighlight) {
            onRouteHighlight(null);
          }
        } catch {
          // Error is handled by the hook
        }
      }
    }
  };

  // Handle quick save (no folder selection)
  const handleQuickSave = () => {
    setShowSaveDialog(true);
  };

  // Get unorganized routes (routes without folders)
  const getUnorganizedRoutes = (): SavedRoute[] => {
    return getRoutesByFolder(undefined);
  };

  // Toggle folder expansion
  const toggleFolderExpansion = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // Handle moving route to folder
  const handleMoveRouteToFolder = async (
    routeId: string,
    folderId?: string,
  ) => {
    try {
      const oldRoute = savedRoutes.find((r) => r.id === routeId);
      const oldFolderId = oldRoute?.folderId;

      await moveRouteToFolder(routeId, folderId);

      // Update folder counts
      if (oldFolderId) {
        const oldFolderRoutes = getRoutesByFolder(oldFolderId);
        await updateFolderRouteCount(oldFolderId, oldFolderRoutes.length);
      }
      if (folderId) {
        const newFolderRoutes = getRoutesByFolder(folderId);
        await updateFolderRouteCount(folderId, newFolderRoutes.length);
      }
    } catch (error) {
      // Error is handled by the hook
    }
  };

  // Handle create folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      await createFolder(
        newFolderName.trim(),
        newFolderDescription.trim() || undefined,
        newFolderColor,
      );
      setShowCreateFolder(false);
      setNewFolderName("");
      setNewFolderDescription("");
      setNewFolderColor("#3B82F6");
    } catch (error) {
      // Error is handled by the hook
    }
  };

  // Render route card component
  const renderRouteCard = (route: SavedRoute) => (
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
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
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
              <div className="flex items-center space-x-2 mb-1">
                <h3 className="font-medium text-gray-900 truncate">
                  {route.name}
                </h3>
                {route.folderId && (
                  <div
                    className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{
                      backgroundColor:
                        getFolderById(route.folderId)?.color || "#6B7280",
                    }}
                    title={
                      getFolderById(route.folderId)?.name || "Unknown folder"
                    }
                  />
                )}
              </div>
              {route.description && (
                <p className="text-sm text-gray-600 mt-1">
                  {route.description}
                </p>
              )}
            </div>
            <div className="flex items-center space-x-2 ml-2">
              <div className="relative group">
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  aria-label="Move to folder"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
                    />
                  </svg>
                </button>
                <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                  <div className="p-2 max-h-48 overflow-y-auto">
                    <button
                      onClick={() =>
                        handleMoveRouteToFolder(route.id, undefined)
                      }
                      className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 ${
                        !route.folderId
                          ? "bg-blue-50 text-blue-700"
                          : "text-gray-700"
                      }`}
                    >
                      📄 No folder
                    </button>
                    {folders.map((folder) => (
                      <button
                        key={folder.id}
                        onClick={() =>
                          handleMoveRouteToFolder(route.id, folder.id)
                        }
                        className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-gray-100 flex items-center space-x-2 ${
                          route.folderId === folder.id
                            ? "bg-blue-50 text-blue-700"
                            : "text-gray-700"
                        }`}
                      >
                        <div
                          className="w-3 h-3 rounded-sm flex-shrink-0"
                          style={{ backgroundColor: folder.color }}
                        />
                        <span className="truncate">{folder.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const url = generateGoogleMapsUrlFromSavedRoute(route);
                  if (url) {
                    openPath(url);
                  }
                }}
                className="text-blue-400 hover:text-blue-600 transition-colors"
                aria-label="Open route in Google Maps"
                title="Open route in Google Maps"
              >
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </button>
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
              <span>{formatDistanceDisplay(route.distance)}</span>
            </div>
            <div className="flex items-center space-x-1">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span>{formatDurationDisplay(route.duration)}</span>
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
  );

  const FOLDER_COLORS = [
    { name: "Blue", value: "#3B82F6" },
    { name: "Green", value: "#10B981" },
    { name: "Purple", value: "#8B5CF6" },
    { name: "Red", value: "#EF4444" },
    { name: "Orange", value: "#F59E0B" },
    { name: "Pink", value: "#EC4899" },
    { name: "Teal", value: "#14B8A6" },
    { name: "Indigo", value: "#6366F1" },
  ];

  const unorganizedRoutes = getUnorganizedRoutes();

  return (
    <div className={`p-4 space-y-6 ${className}`}>
      {/* Success Message */}
      {saveSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded-lg text-sm flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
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
          >
            ×
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saved Routes</h2>
          <p className="text-sm text-gray-600">
            {savedRoutes.length} route{savedRoutes.length !== 1 ? "s" : ""}{" "}
            saved • {folders.length} folder{folders.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Create Folder Button */}
        <button
          onClick={() => setShowCreateFolder(true)}
          className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center space-x-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span>New Folder</span>
        </button>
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
          >
            ×
          </button>
        </div>
      )}

      {/* Save Route Dialog */}
      {showSaveDialog && highlightedRoute && (
        <Portal>
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Save Route
              </h3>

              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Route Name
                  </label>
                  <input
                    type="text"
                    value={generateRouteName(highlightedRoute)}
                    disabled
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                  />
                </div>

                <FolderSelector
                  selectedFolderId={saveDialogFolderId}
                  onFolderSelect={setSaveDialogFolderId}
                  allowNone={true}
                  showCreateOption={true}
                />
              </div>

              <div className="flex space-x-3 justify-end">
                <button
                  onClick={() => setShowSaveDialog(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSaveHighlightedRoute(saveDialogFolderId)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                  disabled={isLoading}
                >
                  {isLoading ? "Saving..." : "Save Route"}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {/* Create Folder Dialog */}
      {showCreateFolder && (
        <Portal>
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Create New Folder
              </h3>

              <form onSubmit={handleCreateFolder} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Folder Name *
                  </label>
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="Enter folder name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description (optional)
                  </label>
                  <textarea
                    value={newFolderDescription}
                    onChange={(e) => setNewFolderDescription(e.target.value)}
                    placeholder="Enter folder description"
                    rows={2}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {FOLDER_COLORS.map((colorOption) => (
                      <button
                        key={colorOption.value}
                        type="button"
                        onClick={() => setNewFolderColor(colorOption.value)}
                        className={`w-8 h-8 rounded-full border-2 transition-all ${
                          newFolderColor === colorOption.value
                            ? "border-gray-800 scale-110"
                            : "border-gray-300 hover:border-gray-500"
                        }`}
                        style={{ backgroundColor: colorOption.value }}
                        title={colorOption.name}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex space-x-3 justify-end mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateFolder(false);
                      setNewFolderName("");
                      setNewFolderDescription("");
                      setNewFolderColor("#3B82F6");
                    }}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newFolderName.trim() || isLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                  >
                    {isLoading ? "Creating..." : "Create Folder"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Portal>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-6 w-6 border-2 border-blue-600 border-t-transparent"></div>
          <span className="ml-2 text-sm text-gray-600">Loading routes...</span>
        </div>
      )}

      {/* Main Content */}
      {!isLoading && (
        <div className="space-y-4">
          {/* Folders Section */}
          {folders.map((folder) => {
            const folderRoutes = getRoutesByFolder(folder.id);
            const isExpanded = expandedFolders.has(folder.id);

            return (
              <div key={folder.id} className="space-y-2">
                {/* Folder Header */}
                <div
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() => toggleFolderExpansion(folder.id)}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-6 h-6 rounded flex items-center justify-center"
                      style={{ backgroundColor: folder.color }}
                    >
                      <svg
                        className="w-4 h-4 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">
                        {folder.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {folderRoutes.length} route
                        {folderRoutes.length !== 1 ? "s" : ""}
                        {folder.description && (
                          <span> • {folder.description}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <svg
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </div>
                </div>

                {/* Folder Routes */}
                {isExpanded && folderRoutes.length > 0 && (
                  <div className="space-y-3">
                    {folderRoutes.map((route) => renderRouteCard(route))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Unorganized Routes Section */}
          {unorganizedRoutes.length > 0 && (
            <div className="space-y-2">
              {/* Unorganized Header */}
              <div className="flex items-center space-x-3 px-3 py-3">
                <div className="w-6 h-6 rounded flex items-center justify-center bg-gray-400">
                  <svg
                    className="w-4 h-4 text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900">
                    Unorganized Routes
                  </div>
                  <div className="text-sm text-gray-500">
                    {unorganizedRoutes.length} route
                    {unorganizedRoutes.length !== 1 ? "s" : ""} without folders
                  </div>
                </div>
              </div>

              {/* Unorganized Routes */}
              <div className="space-y-3">
                {unorganizedRoutes.map((route) => renderRouteCard(route))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {savedRoutes.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <div className="mb-4">
                <svg
                  className="w-12 h-12 mx-auto text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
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
  onSave: (updates: {
    name: string;
    description?: string;
    folderId?: string;
  }) => void;
  onCancel: () => void;
}

const EditRouteForm: React.FC<EditRouteFormProps> = ({
  route,
  onSave,
  onCancel,
}) => {
  const [name, setName] = useState(route.name);
  const [description, setDescription] = useState(route.description || "");
  const [folderId, setFolderId] = useState<string | undefined>(route.folderId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave({
        name: name.trim(),
        description: description.trim() || undefined,
        folderId,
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
      <div>
        <FolderSelector
          selectedFolderId={folderId}
          onFolderSelect={setFolderId}
          allowNone={true}
          showCreateOption={true}
          className="text-sm"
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
