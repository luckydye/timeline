import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAuth } from "./useAuth";
import { API_CONFIG } from "../config";
import type {
  TauriLocationLoggerStatus,
  TauriLoggedPosition,
  TauriLocationLoggerConfig,
  TauriPosition,
} from "../types";

export interface LocationLoggerState {
  status: TauriLocationLoggerStatus | null;
  positions: TauriLoggedPosition[];
  isLoading: boolean;
  error: string | null;
}

export interface LocationLoggerMethods {
  startLogging: (config?: TauriLocationLoggerConfig) => Promise<void>;
  stopLogging: () => Promise<void>;
  refreshStatus: () => Promise<void>;
  refreshPositions: () => Promise<void>;
  clearPositions: () => Promise<void>;
  exportPositions: () => Promise<string>;
  getCurrentPosition: () => Promise<TauriPosition>;
  clearError: () => void;
}

/**
 * Custom hook for managing location logging with Tauri backend
 * Automatically integrates with the authentication system
 */
export const useLocationLogger = (): LocationLoggerState &
  LocationLoggerMethods => {
  const { token, isAuthenticated } = useAuth();

  const [state, setState] = useState<LocationLoggerState>({
    status: null,
    positions: [],
    isLoading: true,
    error: null,
  });

  // Default configuration with authentication endpoint
  const getDefaultConfig = useCallback(
    (): TauriLocationLoggerConfig => ({
      interval_seconds: 3,
      high_accuracy: true,
      timeout_ms: 15000,
      max_age_ms: 30000,
      min_accuracy_meters: 100.0,
      http_config: {
        server_url: `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.LOCATIONS}`,
        request_timeout_ms: 10000,
        batch_size: 10,
        batch_interval_seconds: 3,
      },
    }),
    [],
  );

  // Refresh logger status
  const refreshStatus = useCallback(async () => {
    try {
      const status = await invoke<TauriLocationLoggerStatus>(
        "get_location_logger_status",
      );
      setState((prev) => ({ ...prev, status }));
    } catch (error) {
      console.warn("Failed to refresh logger status:", error);
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Failed to get status",
      }));
    }
  }, []);

  // Sync auth token with Rust backend
  const syncAuthToken = useCallback(async () => {
    try {
      await invoke("set_auth_token", { token });
    } catch (error) {
      console.warn("Failed to sync auth token with location logger:", error);
    }
  }, [token]);

  // Start location logging
  const startLogging = useCallback(
    async (config?: TauriLocationLoggerConfig) => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        if (!isAuthenticated || !token) {
          throw new Error("Authentication required to start location logging");
        }

        const finalConfig = config || getDefaultConfig();

        // Start logging with auth token
        await invoke("start_location_logging", {
          config: finalConfig,
          authToken: token,
        });

        // Refresh status after starting
        await refreshStatus();

        setState((prev) => ({ ...prev, isLoading: false }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error:
            error instanceof Error ? error.message : "Failed to start logging",
        }));
        throw error;
      }
    },
    [isAuthenticated, token, getDefaultConfig, refreshStatus],
  );

  // Stop location logging
  const stopLogging = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      await invoke("stop_location_logging");

      // Refresh status after stopping
      await refreshStatus();

      setState((prev) => ({ ...prev, isLoading: false }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Failed to stop logging",
      }));
      throw error;
    }
  }, [refreshStatus]);

  // Refresh logged positions
  const refreshPositions = useCallback(async () => {
    try {
      const positions = await invoke<TauriLoggedPosition[]>(
        "get_logged_positions",
      );
      setState((prev) => ({ ...prev, positions }));
    } catch (error) {
      console.warn("Failed to refresh positions:", error);
      setState((prev) => ({
        ...prev,
        error:
          error instanceof Error ? error.message : "Failed to get positions",
      }));
    }
  }, []);

  // Clear all logged positions
  const clearPositions = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const clearedCount = await invoke<number>("clear_logged_positions");
      console.log(`Cleared ${clearedCount} positions`);

      // Refresh positions after clearing
      await refreshPositions();

      setState((prev) => ({ ...prev, isLoading: false }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error:
          error instanceof Error ? error.message : "Failed to clear positions",
      }));
      throw error;
    }
  }, [refreshPositions]);

  // Export positions as JSON
  const exportPositions = useCallback(async (): Promise<string> => {
    try {
      return await invoke<string>("export_positions_json");
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to export positions";
      setState((prev) => ({ ...prev, error: errorMsg }));
      throw new Error(errorMsg);
    }
  }, []);

  // Get current position
  const getCurrentPosition = useCallback(async (): Promise<TauriPosition> => {
    try {
      return await invoke<TauriPosition>("get_current_position");
    } catch (error) {
      const errorMsg =
        error instanceof Error
          ? error.message
          : "Failed to get current position";
      setState((prev) => ({ ...prev, error: errorMsg }));
      throw new Error(errorMsg);
    }
  }, []);

  // Clear error state
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // Initialize and sync auth token when authentication changes
  useEffect(() => {
    if (isAuthenticated && token) {
      syncAuthToken();
    }
  }, [isAuthenticated, token, syncAuthToken]);

  // Initial data loading
  useEffect(() => {
    const initialize = async () => {
      setState((prev) => ({ ...prev, isLoading: true }));

      try {
        // Load initial status and positions
        await Promise.all([refreshStatus(), refreshPositions()]);
      } catch (error) {
        console.warn("Failed to initialize location logger:", error);
      } finally {
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    };

    initialize();
  }, [refreshStatus, refreshPositions]);

  // Auto-refresh status and positions when logging is active
  useEffect(() => {
    if (!state.status?.is_running) {
      return;
    }

    const interval = setInterval(() => {
      refreshStatus();
      refreshPositions();
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
  }, [state.status?.is_running, refreshStatus, refreshPositions]);

  return {
    ...state,
    startLogging,
    stopLogging,
    refreshStatus,
    refreshPositions,
    clearPositions,
    exportPositions,
    getCurrentPosition,
    clearError,
  };
};
