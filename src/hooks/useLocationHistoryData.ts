import { useState, useCallback, useRef } from "react";
import { API_CONFIG, getApiUrl, getAuthHeaders, debugLog } from "../config";
import { useAuth } from "./useAuth";

export interface LocationPoint {
  timestamp: string;
  lat: number;
  lng: number;
  altitude?: number;
}

export interface LocationDataState {
  data: LocationPoint[];
  isLoading: boolean;
  error: string | null;
  stats: string;
}

export interface LocationDataMethods {
  loadLocationHistoryData: (
    fromDate?: Date,
    toDate?: Date,
    deviceId?: string,
  ) => Promise<void>;
  clearData: () => void;
  clearError: () => void;
}

export const useLocationHistoryData = (): LocationDataState &
  LocationDataMethods => {
  // Authentication hook
  const { token, logout } = useAuth();

  const [state, setState] = useState<LocationDataState>({
    data: [],
    isLoading: false,
    error: null,
    stats: "Please authenticate to load data",
  });

  // Track the last request to prevent duplicates
  const lastRequestRef = useRef<string | null>(null);

  const loadLocationHistoryData = useCallback(
    async (
      fromDate?: Date,
      toDate?: Date,
      deviceId?: string,
    ): Promise<void> => {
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
      const from = fromDate || oldDate;
      const to = toDate || new Date();

      // Create a unique request identifier
      const requestKey = `${from.toISOString()}-${to.toISOString()}-${token}`;

      // Prevent duplicate requests
      if (lastRequestRef.current === requestKey) {
        return;
      }

      lastRequestRef.current = requestKey;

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

        // Flatten the nested array structure and transform data
        const locationData: LocationPoint[] = data
          .flat()
          .map((item: Record<string, any>) => ({
            timestamp: item.last_updated,
            lat: item.attributes?.latitude,
            lng: item.attributes?.longitude,
            altitude: item.attributes?.altitude,
          }))
          .filter((item: LocationPoint) => item.lat && item.lng); // Filter out invalid coordinates

        setState((prev) => ({
          ...prev,
          data: locationData,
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
      } finally {
        // Clear the request key on completion to allow future requests
        lastRequestRef.current = null;
      }
    },
    [token, logout],
  );

  const clearData = useCallback(() => {
    // Clear any pending request tracking
    lastRequestRef.current = null;
    setState((prev) => ({
      ...prev,
      data: [],
      stats: "Please authenticate to load data",
    }));
  }, []);

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return {
    ...state,
    loadLocationHistoryData,
    clearData,
    clearError,
  };
};
