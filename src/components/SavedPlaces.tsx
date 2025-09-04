import type React from "react";
import { useState, useMemo } from "react";
import type { UnifiedPlace, UnifiedFolder } from "../types";
import { useSavedPlaces } from "../hooks/useSavedPlaces";

interface SavedPlacesProps {
  onPlaceSelect?: (place: UnifiedPlace) => void;
  selectedPlace?: UnifiedPlace | null;
  className?: string;
}

/**
 * Component for displaying and managing saved places from Google, Naver, and Kakao
 * Shows a list of saved places with search, filtering, and folder organization capabilities
 */
export const SavedPlaces: React.FC<SavedPlacesProps> = ({
  onPlaceSelect,
  selectedPlace,
  className = "",
}) => {
  const {
    allPlaces,
    allFolders,
    isLoading,
    error,
    stats,
    clearError,
    searchPlaces,
    getPlacesByFolder,
    getPlacesByCountry,
    getPlacesBySource,
    refreshData,
  } = useSavedPlaces();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [selectedSource, setSelectedSource] = useState<
    "google" | "naver" | "kakao" | "all"
  >("all");
  const [selectedFolder, setSelectedFolder] = useState<string>("all");
  const [showSearch, setShowSearch] = useState(false);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
    new Set(),
  );

  // Get filtered places based on search term and filters
  const filteredPlaces = useMemo(() => {
    let places = searchPlaces(searchTerm);

    if (selectedSource !== "all") {
      places = getPlacesBySource(selectedSource);
      if (searchTerm) {
        places = places.filter(
          (place) =>
            place.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.memo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.folderName?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      }
    }

    if (selectedFolder !== "all") {
      places = getPlacesByFolder(selectedFolder);
      if (searchTerm) {
        places = places.filter(
          (place) =>
            place.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.memo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            place.category?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      }
    }

    if (selectedCountry !== "all") {
      const countryPlaces = getPlacesByCountry(selectedCountry);
      places = places.filter((place) =>
        countryPlaces.some((cp) => cp.id === place.id),
      );
    }

    return places;
  }, [
    searchTerm,
    selectedCountry,
    selectedSource,
    selectedFolder,
    searchPlaces,
    getPlacesByFolder,
    getPlacesByCountry,
    getPlacesBySource,
  ]);

  // Group places by folder for folder view
  const placesByFolder = useMemo(() => {
    const grouped = new Map<
      string,
      { folder: UnifiedFolder; places: UnifiedPlace[] }
    >();

    allFolders.forEach((folder) => {
      grouped.set(folder.id, { folder, places: [] });
    });

    filteredPlaces.forEach((place) => {
      if (place.folderId) {
        const group = grouped.get(place.folderId);
        if (group) {
          group.places.push(place);
        }
      }
    });

    return Array.from(grouped.values()).filter(
      (group) => group.places.length > 0,
    );
  }, [allFolders, filteredPlaces]);

  // Get unique countries for filtering
  const countries = useMemo(() => {
    const countrySet = new Set<string>();
    allPlaces.forEach((place) => {
      if (
        place.source === "google" &&
        place.originalData &&
        "properties" in place.originalData &&
        place.originalData.properties.location?.country_code
      ) {
        countrySet.add(place.originalData.properties.location.country_code);
      }
    });
    return Array.from(countrySet).sort();
  }, [allPlaces]);

  // Helper functions
  function getPlaceDisplayName(place: UnifiedPlace): string {
    return place.name || "Unnamed Place";
  }

  function getSourceIcon(source: "google" | "naver" | "kakao") {
    const iconClass = "w-4 h-4 flex-shrink-0";

    switch (source) {
      case "google":
        return (
          <div className="text-blue-500" title="Google Maps">
            <svg
              className={iconClass}
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-label="Google Maps"
            >
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
          </div>
        );
      case "naver":
        return (
          <div className="text-green-500" title="Naver Maps">
            <svg
              className={iconClass}
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-label="Naver Maps"
            >
              <path d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845z" />
            </svg>
          </div>
        );
      case "kakao":
        return (
          <div className="text-yellow-500" title="Kakao Map">
            <svg
              className={iconClass}
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-label="Kakao Map"
            >
              <path d="M12 3C7.03 3 6.58 6.58 10.95c0 2.49 1.58 4.7 4 6.11v4.44c0 .28.22.5.5.5.1 0 .2-.03.29-.09L12 18.5c4.97 0 9-3.57 9-7.95S16.97 3 12 3z" />
            </svg>
          </div>
        );
      default:
        return null;
    }
  }

  function formatDate(dateString: string): string {
    try {
      return new Date(dateString).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return "Invalid date";
    }
  }

  function handlePlaceClick(place: UnifiedPlace) {
    if (onPlaceSelect) {
      onPlaceSelect(place);
    }
  }

  function handleRefresh() {
    refreshData();
  }

  function toggleFolderExpansion(folderId: string) {
    setExpandedFolders((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(folderId)) {
        newSet.delete(folderId);
      } else {
        newSet.add(folderId);
      }
      return newSet;
    });
  }

  return (
    <div
      className={`bg-white rounded-lg shadow-lg flex flex-col h-full ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saved Places</h2>
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 mt-1">
              <svg
                className="w-4 h-4"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-label="Error"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{error}</span>
              <button
                type="button"
                onClick={clearError}
                className="text-red-800 hover:text-red-900 ml-1"
                aria-label="Clear error"
              >
                ×
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg"
              title={showSearch ? "Hide search" : "Show search"}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-label="Search toggle"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh places"
          >
            <svg
              className={`w-5 h-5 ${isLoading ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-label="Refresh"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      {showSearch && (
        <div className="p-4 bg-gray-50 border-b border-gray-200 space-y-3">
          <div>
            <input
              type="text"
              placeholder="Search places by name, address, category, or comment..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {/* Source Filter */}
            <div>
              <label
                htmlFor="source-filter"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Source
              </label>
              <select
                id="source-filter"
                value={selectedSource}
                onChange={(e) =>
                  setSelectedSource(
                    e.target.value as "google" | "naver" | "kakao" | "all",
                  )
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="all">All Sources</option>
                <option value="google">Google</option>
                <option value="naver">Naver</option>
                <option value="kakao">Kakao</option>
              </select>
            </div>

            {/* Folder Filter */}
            <div>
              <label
                htmlFor="folder-filter"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Folder
              </label>
              <select
                id="folder-filter"
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="all">All Folders</option>
                {allFolders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name} ({folder.itemCount})
                  </option>
                ))}
              </select>
            </div>

            {/* Country Filter */}
            <div>
              <label
                htmlFor="country-filter"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Country
              </label>
              <select
                id="country-filter"
                value={selectedCountry}
                onChange={(e) => setSelectedCountry(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
              >
                <option value="all">All Countries</option>
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Places List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent"></div>
          </div>
        ) : filteredPlaces.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <svg
              className="w-12 h-12 mx-auto mb-3 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-label="No places found"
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
            <p>No saved places found</p>
            {(searchTerm ||
              selectedFolder !== "all" ||
              selectedSource !== "all" ||
              selectedCountry !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCountry("all");
                  setSelectedSource("all");
                  setSelectedFolder("all");
                }}
                className="text-blue-600 hover:text-blue-800 text-sm mt-2"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          // Folder View
          <div className="divide-y divide-gray-100">
            {placesByFolder.map(({ folder, places }) => {
              const isExpanded = expandedFolders.has(folder.id);
              const placesToShow = isExpanded ? places : places.slice(0, 3);

              return (
                <div key={folder.id} className="p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <button
                      type="button"
                      onClick={() => toggleFolderExpansion(folder.id)}
                      className="flex-shrink-0 p-1 rounded-md hover:bg-gray-100 transition-colors"
                      aria-label={
                        isExpanded ? "Collapse folder" : "Expand folder"
                      }
                    >
                      <svg
                        className={`w-4 h-4 text-gray-500 transform transition-transform ${
                          isExpanded ? "rotate-90" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </button>
                    <div
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: folder.color }}
                    />
                    <h3 className="font-semibold text-gray-900">
                      {folder.name}
                    </h3>
                    <span className="text-sm text-gray-500">
                      ({places.length})
                    </span>
                    {getSourceIcon(folder.source)}
                  </div>
                  {folder.description && (
                    <p className="text-sm text-gray-600 mb-3 ml-12">
                      {folder.description}
                    </p>
                  )}
                  <div className="ml-12 space-y-2">
                    {placesToShow.map((place) => (
                      <div
                        key={place.id}
                        onClick={() => handlePlaceClick(place)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handlePlaceClick(place);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        className={`p-3 cursor-pointer rounded-lg transition-colors border ${
                          selectedPlace === place
                            ? "bg-blue-50 border-blue-200"
                            : "hover:bg-gray-50 border-gray-200"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 text-sm truncate">
                              {getPlaceDisplayName(place)}
                            </h4>
                            {place.address && (
                              <p className="text-xs text-gray-600 mt-1 truncate">
                                {place.address}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                              <span>
                                {formatDate(place.date.toISOString())}
                              </span>
                              {place.category && (
                                <>
                                  <span>•</span>
                                  <span>{place.category}</span>
                                </>
                              )}
                            </div>
                            {place.memo && place.memo.trim() && (
                              <p className="text-xs text-gray-600 mt-1 italic">
                                "{place.memo}"
                              </p>
                            )}
                            {place.url && (
                              <a
                                href={place.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 mt-1"
                              >
                                <span>
                                  View on{" "}
                                  {place.source === "google"
                                    ? "Google Maps"
                                    : place.source === "naver"
                                      ? "Naver Maps"
                                      : "Kakao Map"}
                                </span>
                                <svg
                                  className="w-3 h-3"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                  aria-label="External link"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                                  />
                                </svg>
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {!isExpanded && places.length > 3 && (
                      <button
                        type="button"
                        onClick={() => toggleFolderExpansion(folder.id)}
                        className="w-full text-xs text-blue-600 hover:text-blue-800 text-center py-2 hover:bg-gray-50 rounded-md transition-colors"
                      >
                        Show {places.length - 3} more places...
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
