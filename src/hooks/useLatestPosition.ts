import { useState, useCallback, useRef } from "react";
import { API_CONFIG, getApiUrl, getAuthHeaders, debugLog } from "../config";
import { useAuth } from "./useAuth";

interface LocationPoint {
  timestamp: string;
  lat: number;
  lng: number;
  altitude?: number;
}

interface LocationDataState {
  data?: LocationPoint;
  isLoading: boolean;
  error: string | null;
  stats: string;
}

export const useLatestPosition = () => {
  const { token, logout } = useAuth();
  const [state, setState] = useState<LocationDataState>({
    data: undefined,
    isLoading: false,
    error: null,
    stats: "Please authenticate to load data",
  });

  const loadPositionData = useCallback(
    async (deviceId?: string): Promise<void> => {
      if (!deviceId) {
        return;
      }

      if (!token) {
        setState((prev) => ({
          ...prev,
          error: "Authentication token required",
          stats: "Authentication required to load data",
        }));
        return;
      }

      // Set default dates if not provided
      const oldDate = new Date();
      oldDate.setDate(new Date().getDate() - 1);
      const from = oldDate;
      const to = new Date();

      setState((prev) => {
        if (prev.isLoading) return prev;
        return { ...prev, isLoading: true, error: null };
      });

      try {
        setState((prev) => ({
          ...prev,
          stats: `From ${from.toLocaleDateString()} to ${to.toLocaleDateString()}`,
        }));

        debugLog(from, to);

        const response = await fetch(
          `${getApiUrl(API_CONFIG.ENDPOINTS.ROUTES)}?from=${from.toISOString()}&to=${to.toISOString()}&device=${deviceId}`,
          {
            headers: getAuthHeaders(token),
          },
        );

        // Handle authentication errors
        if (response.status === 401 || response.status === 403) {
          logout();
          throw new Error("Authentication failed. Please login again.");
        }

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `API request failed: ${response.status} ${response.statusText}. ${errorText}`,
          );
        }

        const data = await response.json();

        // Validate data structure
        if (!Array.isArray(data) && !Array.isArray(data.flat?.())) {
          console.log(data);
          console.warn("Unexpected data format received:", data);
          throw new Error("Invalid data format received from API");
        }

        // Flatten the nested array structure and get the latest point
        const flattenedData = data
          .flat()
          .map((item: Record<string, any>) => ({
            timestamp: item.last_updated,
            lat: item.attributes?.latitude,
            lng: item.attributes?.longitude,
            altitude: item.attributes?.altitude,
          }))
          .filter((item: LocationPoint) => item.lat && item.lng); // Filter out invalid coordinates

        // Get only the latest point (most recent timestamp)
        const latestPoint = flattenedData.reduce((latest, current) => {
          return new Date(current.timestamp) > new Date(latest.timestamp)
            ? current
            : latest;
        }, flattenedData[0]);

        setState((prev) => ({
          ...prev,
          data: latestPoint,
          isLoading: false,
          error: null,
        }));
      } catch (error) {
        console.error("Error loading location data:", error);
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";

        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: `Error loading location data: ${errorMessage}`,
          stats: `Error: ${errorMessage}`,
        }));
      }
    },
    [],
  );

  const clearData = useCallback(() => {
    // Clear any pending request tracking
    setState((prev) => ({
      ...prev,
      data: undefined,
      stats: "Please authenticate to load data",
    }));
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    loadPositionData,
    clearData,
    clearError,
  };
};
