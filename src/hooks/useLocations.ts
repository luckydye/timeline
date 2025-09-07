import { useState, useCallback, useRef } from "react";
import { API_CONFIG, getApiUrl, getAuthHeaders, debugLog } from "../config";
import { useAuth } from "./useAuth";

export const useLocations = () => {
  const { token, logout } = useAuth();

  const [state, setState] = useState({
    data: [],
    isLoading: false,
    error: null,
  });

  const loadLocations = useCallback(async (): Promise<void> => {
    if (!token) {
      setState((prev) => ({
        ...prev,
        error: "Authentication token required",
      }));
      return;
    }

    setState((prev) => {
      if (prev.isLoading) return prev;
      return { ...prev, isLoading: true, error: null };
    });

    try {
      const response = await fetch(
        `${getApiUrl(API_CONFIG.ENDPOINTS.LOCATIONS)}`,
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

      setState((prev) => ({
        ...prev,
        data: data.docs,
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
      }));
    }
  }, [token, logout]);

  return {
    ...state,
    loadLocations,
  };
};
