import { useState, useEffect, useCallback } from "react";
import type {
  SavedPlacesCollection,
  SavedPlace,
  NaverBookmarksData,
  KakaoBookmarksData,
  ApiPlacesResponse,
  UnifiedPlace,
  UnifiedFolder,
} from "../types";
import { BookmarkService } from "../utils/bookmarkService";
import { getApiUrl, getAuthHeaders, API_CONFIG } from "../config";

interface UseSavedPlacesState {
  allPlaces: UnifiedPlace[];
  allFolders: UnifiedFolder[];
  isLoading: boolean;
  error: string | null;
  stats: {
    google: number;
    naver: number;
    kakao: number;
    api: number;
    total: number;
  };
}

interface UseSavedPlacesReturn extends UseSavedPlacesState {
  loadSavedPlaces: () => Promise<void>;
  clearError: () => void;
  searchPlaces: (searchTerm: string) => UnifiedPlace[];
  getPlacesByFolder: (folderId?: string) => UnifiedPlace[];
  getPlacesBySource: (
    source: "google" | "naver" | "kakao" | "api" | "all",
  ) => UnifiedPlace[];
  getPlacesByCountry: (countryCode: string) => UnifiedPlace[];
  refreshData: () => Promise<void>;
}

/**
 * Custom hook for managing saved places data
 * Loads saved places from Google, Naver, and Kakao JSON files, plus API places from luckydye.de
 * Provides unified interface with folder support for all place sources
 */
export const useSavedPlaces = (): UseSavedPlacesReturn => {
  const [state, setState] = useState<UseSavedPlacesState>({
    allPlaces: [],
    allFolders: [],
    isLoading: false,
    error: null,
    stats: {
      google: 0,
      naver: 0,
      kakao: 0,
      api: 0,
      total: 0,
    },
  });

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  const searchPlaces = useCallback(
    (searchTerm: string): UnifiedPlace[] => {
      return BookmarkService.searchPlaces(state.allPlaces, searchTerm);
    },
    [state.allPlaces],
  );

  const getPlacesByFolder = useCallback(
    (folderId?: string): UnifiedPlace[] => {
      return BookmarkService.getPlacesByFolder(state.allPlaces, folderId);
    },
    [state.allPlaces],
  );

  const loadSavedPlaces = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log(
        "useSavedPlaces: Loading saved places from Google, Naver, Kakao JSON files and luckydye.de API",
      );

      // Get token for API requests
      const token = localStorage.getItem(API_CONFIG.STORAGE.TOKEN_KEY);

      // Load all bookmark sources in parallel
      const promises = [
        fetch("./Saved Places.json"),
        fetch("./Naver Bookmarks.json"),
        fetch("./Kakao Bookmarks.json"),
      ];

      // Add API request if token is available
      if (token) {
        promises.push(
          fetch(getApiUrl(API_CONFIG.ENDPOINTS.PLACES), {
            headers: getAuthHeaders(token),
          }),
        );
      }

      const responses = await Promise.allSettled(promises);
      const [googleResponse, naverResponse, kakaoResponse, apiResponse] =
        responses;

      let googlePlaces: SavedPlace[] = [];
      let naverData: NaverBookmarksData | null = null;
      let kakaoData: KakaoBookmarksData | null = null;
      let apiData: ApiPlacesResponse | null = null;
      let errors: string[] = [];

      // Process Google Places
      if (googleResponse.status === "fulfilled" && googleResponse.value.ok) {
        try {
          const googleDataResponse: SavedPlacesCollection =
            await googleResponse.value.json();
          if (
            googleDataResponse &&
            googleDataResponse.type === "FeatureCollection" &&
            Array.isArray(googleDataResponse.features)
          ) {
            googlePlaces = googleDataResponse.features.filter((place) => {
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
          const naverDataResponse: NaverBookmarksData =
            await naverResponse.value.json();
          if (
            naverDataResponse &&
            naverDataResponse.my &&
            naverDataResponse.my.bookmarkSync &&
            Array.isArray(naverDataResponse.my.bookmarkSync.bookmarks)
          ) {
            naverData = naverDataResponse;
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

      // Process Kakao Places
      if (kakaoResponse.status === "fulfilled" && kakaoResponse.value.ok) {
        try {
          const kakaoDataResponse: KakaoBookmarksData =
            await kakaoResponse.value.json();
          if (
            kakaoDataResponse &&
            kakaoDataResponse.status?.code === "SUCCESS" &&
            Array.isArray(kakaoDataResponse.result)
          ) {
            kakaoData = kakaoDataResponse;
          }
        } catch (err) {
          errors.push("Invalid Kakao Bookmarks data format");
          console.error("Error parsing Kakao Bookmarks:", err);
        }
      } else if (kakaoResponse.status === "rejected") {
        errors.push("Failed to load Kakao Bookmarks");
        console.error("Failed to load Kakao Bookmarks:", kakaoResponse.reason);
      } else {
        errors.push(
          `Kakao Bookmarks: ${kakaoResponse.value.status} ${kakaoResponse.value.statusText}`,
        );
      }

      // Process API Places
      if (
        apiResponse &&
        apiResponse.status === "fulfilled" &&
        apiResponse.value.ok
      ) {
        try {
          const apiDataResponse: ApiPlacesResponse =
            await apiResponse.value.json();
          if (apiDataResponse && Array.isArray(apiDataResponse.docs)) {
            apiData = apiDataResponse;
          }
        } catch (err) {
          errors.push("Invalid API Places data format");
          console.error("Error parsing API Places:", err);
        }
      } else if (apiResponse && apiResponse.status === "rejected") {
        errors.push("Failed to load API Places");
        console.error("Failed to load API Places:", apiResponse.reason);
      } else if (apiResponse && apiResponse.status === "fulfilled") {
        errors.push(
          `API Places: ${apiResponse.value.status} ${apiResponse.value.statusText}`,
        );
      }

      // Use BookmarkService to combine all sources
      const { places, folders, stats } = BookmarkService.combineAllSources(
        googlePlaces,
        naverData,
        kakaoData,
        apiData,
      );

      console.log("useSavedPlaces: Loaded places", {
        ...stats,
        folders: folders.length,
        errors: errors.length,
      });

      setState((prev) => ({
        ...prev,
        allPlaces: places,
        allFolders: folders,
        stats,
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
  }, []);

  const refreshData = useCallback(async () => {
    await loadSavedPlaces();
  }, [loadSavedPlaces]);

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
        // For Naver and Kakao places, we could try to extract country from address if needed
        return false;
      });
    },
    [state.allPlaces],
  );

  const getPlacesBySource = useCallback(
    (source: "google" | "naver" | "kakao" | "api" | "all"): UnifiedPlace[] => {
      return BookmarkService.getPlacesBySource(state.allPlaces, source);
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
    searchPlaces,
    getPlacesByFolder,
    getPlacesByCountry,
    getPlacesBySource,
    refreshData,
  };
};
