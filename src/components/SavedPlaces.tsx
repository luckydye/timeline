import React, { useState, useMemo } from "react";
import type { UnifiedPlace } from "../types";
import { useSavedPlaces } from "../hooks/useSavedPlaces";

interface SavedPlacesProps {
  onPlaceSelect?: (place: UnifiedPlace) => void;
  selectedPlace?: UnifiedPlace | null;
  className?: string;
}

/**
 * Component for displaying and managing saved places
 * Shows a list of saved places with search and filtering capabilities
 */
export const SavedPlaces: React.FC<SavedPlacesProps> = ({
  onPlaceSelect,
  selectedPlace,
  className = "",
}) => {
  const {
    allPlaces,
    isLoading,
    error,
    totalPlaces,
    googleCount,
    naverCount,
    clearError,
    filterPlaces,
    getPlacesByCountry,
    getPlacesBySource,
    refreshData,
  } = useSavedPlaces();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("all");
  const [selectedSource, setSelectedSource] = useState<
    "google" | "naver" | "all"
  >("all");
  const [showSearch, setShowSearch] = useState(false);

  // Get filtered places based on search term and filters
  const filteredPlaces = useMemo(() => {
    let places = filterPlaces(searchTerm);

    if (selectedSource !== "all") {
      places = places.filter((place) => place.source === selectedSource);
    }

    if (selectedCountry !== "all") {
      places = getPlacesByCountry(selectedCountry);
      if (selectedSource !== "all") {
        places = places.filter((place) => place.source === selectedSource);
      }
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        places = places.filter(
          (place) =>
            place.name?.toLowerCase().includes(term) ||
            place.address?.toLowerCase().includes(term) ||
            place.memo?.toLowerCase().includes(term) ||
            place.category?.toLowerCase().includes(term),
        );
      }
    }

    return places;
  }, [
    filterPlaces,
    getPlacesByCountry,
    searchTerm,
    selectedCountry,
    selectedSource,
  ]);

  // Get unique countries for filtering
  const countries = useMemo(() => {
    const countrySet = new Set<string>();
    allPlaces.forEach((place) => {
      if (
        place.source === "google" &&
        place.originalData &&
        "properties" in place.originalData
      ) {
        if (place.originalData.properties.location?.country_code) {
          countrySet.add(place.originalData.properties.location.country_code);
        }
      }
    });
    return Array.from(countrySet).sort();
  }, [allPlaces]);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch {
      return dateString;
    }
  };

  const getPlaceDisplayName = (place: UnifiedPlace) => {
    return place.name;
  };

  const getSourceIcon = (source: "google" | "naver") => {
    if (source === "google") {
      return (
        <div className="w-4 h-4 bg-blue-500 rounded-sm flex items-center justify-center">
          <span className="text-white text-xs font-bold">G</span>
        </div>
      );
    } else {
      return (
        <div className="w-4 h-4 bg-green-500 rounded-sm flex items-center justify-center">
          <span className="text-white text-xs font-bold">N</span>
        </div>
      );
    }
  };

  const handlePlaceClick = (place: UnifiedPlace) => {
    onPlaceSelect?.(place);
  };

  const handleRefresh = async () => {
    await refreshData();
  };

  if (error) {
    return (
      <div className={`p-4 ${className}`}>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-red-800 font-medium">
                Error Loading Saved Places
              </h3>
              <p className="text-red-600 text-sm mt-1">{error}</p>
            </div>
            <button
              onClick={clearError}
              className="text-red-400 hover:text-red-600 p-1"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
          <button
            onClick={handleRefresh}
            className="mt-3 px-3 py-1 bg-red-100 text-red-700 rounded text-sm hover:bg-red-200 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Saved Places</h2>
          <p className="text-sm text-gray-600">
            {isLoading
              ? "Loading..."
              : `${filteredPlaces.length} of ${totalPlaces} places`}
          </p>
          {!isLoading && (googleCount > 0 || naverCount > 0) && (
            <p className="text-xs text-gray-500 mt-1">
              Google: {googleCount} • Naver: {naverCount}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            title="Toggle search"
          >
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
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </button>
          <button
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
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedSource}
              onChange={(e) =>
                setSelectedSource(e.target.value as "google" | "naver" | "all")
              }
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="all">All Sources</option>
              <option value="google">Google Maps</option>
              <option value="naver">Naver Maps</option>
            </select>
            <select
              value={selectedCountry}
              onChange={(e) => setSelectedCountry(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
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
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedCountry("all");
                  setSelectedSource("all");
                }}
                className="text-blue-600 hover:text-blue-800 text-sm mt-2"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredPlaces.map((place, index) => {
              const isSelected = selectedPlace === place;
              const displayName = getPlaceDisplayName(place);
              const isGooglePlace = place.source === "google";

              return (
                <div
                  key={place.id}
                  onClick={() => handlePlaceClick(place)}
                  className={`p-4 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-blue-50 border-r-4 border-blue-500"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                        place.source === "google"
                          ? "bg-blue-500"
                          : "bg-green-500"
                      }`}
                    >
                      <svg
                        className="w-6 h-6 text-white"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900 truncate">
                          {displayName}
                        </h3>
                        {getSourceIcon(place.source)}
                      </div>

                      {place.address && (
                        <p className="text-sm text-gray-600 mt-1">
                          {place.address}
                        </p>
                      )}

                      {place.category && (
                        <p className="text-xs text-gray-500 mt-1">
                          {place.category}
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                        <span>{formatDate(place.date.toISOString())}</span>
                        {isGooglePlace &&
                          place.originalData &&
                          "properties" in place.originalData &&
                          place.originalData.properties.location
                            ?.country_code && (
                            <>
                              <span>•</span>
                              <span className="bg-gray-100 px-2 py-1 rounded">
                                {
                                  place.originalData.properties.location
                                    .country_code
                                }
                              </span>
                            </>
                          )}
                      </div>

                      {place.url && (
                        <a
                          href={place.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 mt-2"
                        >
                          <span>
                            View on{" "}
                            {place.source === "google"
                              ? "Google Maps"
                              : "Naver Maps"}
                          </span>
                          <svg
                            className="w-3 h-3"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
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

                      {place.memo && place.memo.trim() && (
                        <p className="text-xs text-gray-600 mt-2 italic">
                          "{place.memo}"
                        </p>
                      )}
                    </div>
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
