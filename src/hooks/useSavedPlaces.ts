import { useState, useEffect, useCallback } from "react";
import type {
  SavedPlacesCollection,
  SavedPlace,
  NaverBookmarksData,
  UnifiedPlace,
} from "../types";

interface UseSavedPlacesState {
  savedPlaces: SavedPlace[];
  naverPlaces: UnifiedPlace[];
  allPlaces: UnifiedPlace[];
  isLoading: boolean;
  error: string | null;
  totalPlaces: number;
  googleCount: number;
  naverCount: number;
}

interface UseSavedPlacesReturn extends UseSavedPlacesState {
  loadSavedPlaces: () => Promise<void>;
  clearError: () => void;
  filterPlaces: (searchTerm: string) => UnifiedPlace[];
  getPlacesByCountry: (countryCode: string) => UnifiedPlace[];
  getPlacesBySource: (source: "google" | "naver" | "all") => UnifiedPlace[];
  refreshData: () => Promise<void>;
}

/**
 * Custom hook for managing saved places data
 * Loads saved places from Google and Naver JSON files and provides unified interface
 */
export const useSavedPlaces = (): UseSavedPlacesReturn => {
  const [state, setState] = useState<UseSavedPlacesState>({
    savedPlaces: [],
    naverPlaces: [],
    allPlaces: [],
    isLoading: false,
    error: null,
    totalPlaces: 0,
    googleCount: 0,
    naverCount: 0,
  });

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const convertNaverToUnified = useCallback(
    (naverBookmark: NaverBookmarksData): UnifiedPlace[] => {
      const bookmarks = naverBookmark.my.bookmarkSync.bookmarks;

      return bookmarks
        .map((entry) => {
          const bookmark = entry.bookmark;
          return {
            id: `naver_${bookmark.bookmarkId}`,
            name: bookmark.name || bookmark.displayName || "Unnamed Place",
            coordinates: [bookmark.px, bookmark.py] as [number, number],
            address: bookmark.address,
            category: bookmark.mcidName,
            source: "naver" as const,
            date: new Date(bookmark.creationTime),
            url: `https://map.naver.com/v5/entry/place/${bookmark.sid}`,
            memo: bookmark.memo,
            originalData: bookmark,
          };
        })
        .filter((place) => {
          // Filter out places with invalid coordinates
          const [lng, lat] = place.coordinates;
          return lat !== 0 || lng !== 0;
        });
    },
    [],
  );

  const convertGoogleToUnified = useCallback(
    (googlePlaces: SavedPlace[]): UnifiedPlace[] => {
      return googlePlaces
        .map((place) => {
          const [lng, lat] = place.geometry.coordinates;
          return {
            id: `google_${lng}_${lat}_${place.properties.date}`,
            name:
              place.properties.location?.name ||
              place.properties.Comment ||
              "Unnamed Place",
            coordinates: [lng, lat] as [number, number],
            address: place.properties.location?.address,
            category: undefined,
            source: "google" as const,
            date: new Date(place.properties.date),
            url: place.properties.google_maps_url,
            memo: place.properties.Comment,
            originalData: place,
          };
        })
        .filter((place) => {
          // Filter out places with invalid coordinates
          const [lng, lat] = place.coordinates;
          return lat !== 0 || lng !== 0;
        });
    },
    [],
  );

  const loadSavedPlaces = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log(
        "useSavedPlaces: Loading saved places from Google and Naver JSON files",
      );

      // Load both Google and Naver places in parallel
      const [googleResponse, naverResponse] = await Promise.allSettled([
        fetch("/Saved Places.json"),
        fetch("/Naver Bookmarks.json"),
      ]);

      let googlePlaces: SavedPlace[] = [];
      let naverPlaces: UnifiedPlace[] = [];
      let errors: string[] = [];

      // Process Google Places
      if (googleResponse.status === "fulfilled" && googleResponse.value.ok) {
        try {
          const googleData: SavedPlacesCollection =
            await googleResponse.value.json();
          if (
            googleData &&
            googleData.type === "FeatureCollection" &&
            Array.isArray(googleData.features)
          ) {
            googlePlaces = googleData.features.filter((place) => {
              const [lng, lat] = place.geometry.coordinates;
              return lat !== 0 || lng !== 0;
            });
          }
        } catch (err) {
          errors.push("Invalid Google Places data format");
          console.error("Error parsing Google Places:", err);
        }
      } else if (googleResponse.status === "rejected") {
        errors.push("Failed to load Google Places");
        console.error("Failed to load Google Places:", googleResponse.reason);
      } else {
        errors.push(
          `Google Places: ${googleResponse.value.status} ${googleResponse.value.statusText}`,
        );
      }

      // Process Naver Places
      if (naverResponse.status === "fulfilled" && naverResponse.value.ok) {
        try {
          const naverData: NaverBookmarksData =
            await naverResponse.value.json();
          if (
            naverData &&
            naverData.my &&
            naverData.my.bookmarkSync &&
            Array.isArray(naverData.my.bookmarkSync.bookmarks)
          ) {
            naverPlaces = convertNaverToUnified(naverData);
          }
        } catch (err) {
          errors.push("Invalid Naver Bookmarks data format");
          console.error("Error parsing Naver Bookmarks:", err);
        }
      } else if (naverResponse.status === "rejected") {
        errors.push("Failed to load Naver Bookmarks");
        console.error("Failed to load Naver Bookmarks:", naverResponse.reason);
      } else {
        errors.push(
          `Naver Bookmarks: ${naverResponse.value.status} ${naverResponse.value.statusText}`,
        );
      }

      // Convert Google places to unified format
      const unifiedGooglePlaces = convertGoogleToUnified(googlePlaces);

      // Combine all places
      const allPlaces = [...unifiedGooglePlaces, ...naverPlaces];

      console.log("useSavedPlaces: Loaded places", {
        google: unifiedGooglePlaces.length,
        naver: naverPlaces.length,
        total: allPlaces.length,
        errors: errors.length,
      });

      setState((prev) => ({
        ...prev,
        savedPlaces: googlePlaces,
        naverPlaces: naverPlaces,
        allPlaces: allPlaces,
        totalPlaces: allPlaces.length,
        googleCount: unifiedGooglePlaces.length,
        naverCount: naverPlaces.length,
        isLoading: false,
        error:
          errors.length > 0
            ? `Some sources failed: ${errors.join(", ")}`
            : null,
      }));
    } catch (error) {
      console.error("useSavedPlaces: Error loading saved places:", error);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load saved places",
      }));
    }
  }, [convertNaverToUnified, convertGoogleToUnified]);

  const refreshData = useCallback(async () => {
    await loadSavedPlaces();
  }, [loadSavedPlaces]);

  const filterPlaces = useCallback(
    (searchTerm: string): UnifiedPlace[] => {
      if (!searchTerm.trim()) {
        return state.allPlaces;
      }

      const term = searchTerm.toLowerCase();
      return state.allPlaces.filter((place) => {
        return (
          place.name?.toLowerCase().includes(term) ||
          place.address?.toLowerCase().includes(term) ||
          place.memo?.toLowerCase().includes(term) ||
          place.category?.toLowerCase().includes(term)
        );
      });
    },
    [state.allPlaces],
  );

  const getPlacesByCountry = useCallback(
    (countryCode: string): UnifiedPlace[] => {
      return state.allPlaces.filter((place) => {
        if (
          place.source === "google" &&
          place.originalData &&
          "properties" in place.originalData
        ) {
          return (
            place.originalData.properties.location?.country_code === countryCode
          );
        }
        // For Naver places, we could try to extract country from address if needed
        return false;
      });
    },
    [state.allPlaces],
  );

  const getPlacesBySource = useCallback(
    (source: "google" | "naver" | "all"): UnifiedPlace[] => {
      if (source === "all") {
        return state.allPlaces;
      }
      return state.allPlaces.filter((place) => place.source === source);
    },
    [state.allPlaces],
  );

  // Load saved places on mount
  useEffect(() => {
    loadSavedPlaces();
  }, [loadSavedPlaces]);

  return {
    ...state,
    loadSavedPlaces,
    clearError,
    filterPlaces,
    getPlacesByCountry,
    getPlacesBySource,
    refreshData,
  };
};
