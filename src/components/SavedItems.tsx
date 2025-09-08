import { type FC, useState, useMemo } from "react";
import { useSavedRoutes } from "../hooks/useSavedRoutes";
import { useSavedPlaces } from "../hooks/useSavedPlaces";
import type { SavedRoute, UnifiedPlace, LocationPoint } from "../types";
import type { DetectedRoute } from "../utils/routeUtils";

interface SavedItemsProps {
  currentLocationData?: LocationPoint[];
  highlightedRoute?: DetectedRoute | null;
  selectedPlace?: UnifiedPlace | null;
  onLoadRoute?: (locationData: LocationPoint[], savedRoute: SavedRoute) => void;
  onRouteHighlight?: (route: DetectedRoute | null) => void;
  onPlaceSelect?: (place: UnifiedPlace | null) => void;
  className?: string;
}

type TabType = "routes" | "places";

export const SavedItems: FC<SavedItemsProps> = ({
  selectedPlace,
  onLoadRoute,
  onPlaceSelect,
  className = "",
}) => {
  const [activeTab, setActiveTab] = useState<TabType>("routes");
  const [searchTerm, setSearchTerm] = useState("");

  // Routes data
  const {
    savedRoutes,
    isLoading: routesLoading,
    error: routesError,
    getRouteLocationData,
  } = useSavedRoutes();

  // Places data
  const {
    isLoading: placesLoading,
    error: placesError,
    searchPlaces,
    stats: placesStats,
  } = useSavedPlaces();

  // Filter routes based on search
  const filteredRoutes = useMemo(() => {
    if (!searchTerm) return savedRoutes;
    return savedRoutes.filter(
      (route) =>
        route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        route.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [savedRoutes, searchTerm]);

  // Filter places based on search
  const filteredPlaces = useMemo(() => {
    return searchPlaces(searchTerm);
  }, [searchPlaces, searchTerm]);

  // Handle loading a saved route
  const handleLoadRoute = (route: SavedRoute) => {
    const locationData = getRouteLocationData(route);
    if (locationData.length > 0 && onLoadRoute) {
      onLoadRoute(locationData, route);
    }
  };

  // Handle place selection
  const handlePlaceClick = (place: UnifiedPlace) => {
    if (onPlaceSelect) {
      onPlaceSelect(selectedPlace?.id === place.id ? null : place);
    }
  };

  // Format date for display
  const formatDate = (dateString: string | Date) => {
    const date =
      typeof dateString === "string" ? new Date(dateString) : dateString;
    return date.toLocaleDateString(undefined, {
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

  // Get place display name
  const getPlaceDisplayName = (place: UnifiedPlace): string => {
    return place.name || place.address || "Unnamed Place";
  };

  // Get source icon for places
  const getSourceIcon = (source: string) => {
    switch (source) {
      case "google":
        return "🅶";
      case "naver":
        return "🅽";
      case "kakao":
        return "🅺";
      default:
        return "📍";
    }
  };

  const isLoading = routesLoading || placesLoading;
  const hasError = routesError || placesError;

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header with tabs */}
      <div className="flex-shrink-0 border-b border-gray-200 bg-white">
        <div className="flex">
          <button
            type="button"
            onClick={() => setActiveTab("routes")}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "routes"
                ? "border-blue-500 text-blue-600 bg-blue-50"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Routes
            {savedRoutes.length > 0 && (
              <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                {savedRoutes.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("places")}
            className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "places"
                ? "border-blue-500 text-blue-600 bg-blue-50"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            Places
            {placesStats.total > 0 && (
              <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-blue-600 rounded-full">
                {placesStats.total}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="flex-shrink-0 p-4 bg-gray-50 border-b border-gray-200">
        <div className="relative">
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-500">Loading {activeTab}...</p>
          </div>
        )}

        {hasError && (
          <div className="p-4 text-center text-red-600">
            <p>Error loading {activeTab}</p>
            <p className="text-sm text-gray-500">
              {routesError || placesError}
            </p>
          </div>
        )}

        {!isLoading && !hasError && (
          <>
            {/* Routes Tab */}
            {activeTab === "routes" && (
              <div className="space-y-2 p-4">
                {filteredRoutes.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-gray-400 mb-2">
                      <svg
                        className="w-12 h-12 mx-auto"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m-6 3l6-3"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-500">
                      {searchTerm
                        ? "No routes match your search"
                        : "No saved routes yet"}
                    </p>
                  </div>
                ) : (
                  filteredRoutes.map((route) => (
                    <div
                      key={route.id}
                      className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow"
                    >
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
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{formatDistance(route.distance)}</span>
                            <span>{formatDuration(route.duration)}</span>
                            <span>{formatDate(route.createdAt)}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLoadRoute(route)}
                          className="ml-4 px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors"
                        >
                          Load
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Places Tab */}
            {activeTab === "places" && (
              <div className="space-y-2 p-4">
                {filteredPlaces.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-gray-400 mb-2">
                      <svg
                        className="w-12 h-12 mx-auto"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    </div>
                    <p className="text-gray-500">
                      {searchTerm
                        ? "No places match your search"
                        : "No saved places yet"}
                    </p>
                  </div>
                ) : (
                  filteredPlaces.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handlePlaceClick(place)}
                      className={`w-full text-left bg-white rounded-lg border p-4 cursor-pointer transition-all ${
                        selectedPlace?.id === place.id
                          ? "border-blue-500 ring-2 ring-blue-200 shadow-md"
                          : "border-gray-200 hover:shadow-md hover:border-gray-300"
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="text-lg">
                          {getSourceIcon(place.source)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 truncate">
                            {getPlaceDisplayName(place)}
                          </h3>
                          {place.address && place.address !== place.name && (
                            <p className="text-sm text-gray-600 mt-1 truncate">
                              {place.address}
                            </p>
                          )}
                          {place.memo && (
                            <p className="text-sm text-gray-500 mt-1">
                              {place.memo}
                            </p>
                          )}
                          <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                            <span>{place.source.toUpperCase()}</span>
                            {place.category && <span>{place.category}</span>}
                            <span>{formatDate(place.date)}</span>
                            {place.folderName && (
                              <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                                {place.folderName}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
