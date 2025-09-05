import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

interface AutoStartStatus {
  isEnabled: boolean;
  isInitialized: boolean;
  error: string | null;
}

/**
 * Hook for managing auto-start location logging functionality
 *
 * This hook:
 * - Initializes the location logger on first render
 * - Manages auto-start preferences
 * - Provides status and error handling
 * - Can be used in the main app component to enable automatic logging
 */
export function useLocationAutoStart() {
  const [status, setStatus] = useState<AutoStartStatus>({
    isEnabled: false,
    isInitialized: false,
    error: null,
  });

  // Initialize the location logger on hook mount
  useEffect(() => {
    let mounted = true;

    const initializeAutoStart = async () => {
      try {
        // Initialize the location logger (handles auto-start logic)
        await invoke("initialize_location_logger");

        // Get current auto-start preference
        const autoStartEnabled = await invoke<boolean>(
          "get_auto_start_enabled",
        );

        if (mounted) {
          setStatus({
            isEnabled: autoStartEnabled,
            isInitialized: true,
            error: null,
          });
        }
      } catch (error) {
        console.error("Failed to initialize location auto-start:", error);

        if (mounted) {
          setStatus({
            isEnabled: false,
            isInitialized: true,
            error: `Failed to initialize: ${error}`,
          });
        }
      }
    };

    initializeAutoStart();

    return () => {
      mounted = false;
    };
  }, []);

  /**
   * Toggle auto-start preference
   */
  const toggleAutoStart = async (enabled: boolean): Promise<void> => {
    try {
      await invoke("set_auto_start_enabled", { enabled });

      setStatus((prev) => ({
        ...prev,
        isEnabled: enabled,
        error: null,
      }));
    } catch (error) {
      const errorMessage = `Failed to update auto-start preference: ${error}`;
      console.error(errorMessage);

      setStatus((prev) => ({
        ...prev,
        error: errorMessage,
      }));

      throw error; // Re-throw so caller can handle
    }
  };

  /**
   * Check current logging status
   */
  const checkLoggingStatus = async () => {
    try {
      const loggingStatus = await invoke("get_location_logger_status");
      return loggingStatus;
    } catch (error) {
      console.error("Failed to check logging status:", error);
      throw error;
    }
  };

  /**
   * Manually start logging with custom config
   */
  const startLogging = async (config?: {
    interval_seconds?: number;
    high_accuracy?: boolean;
    timeout_ms?: number;
    max_age_ms?: number;
    min_accuracy_meters?: number;
  }) => {
    try {
      const defaultConfig = {
        interval_seconds: 300, // 5 minutes
        high_accuracy: false,
        timeout_ms: 20000,
        max_age_ms: 60000,
        min_accuracy_meters: 200.0,
      };

      const finalConfig = { ...defaultConfig, ...config };

      const result = await invoke("start_location_logging", {
        config: finalConfig,
      });

      return result;
    } catch (error) {
      console.error("Failed to start logging:", error);
      throw error;
    }
  };

  /**
   * Stop logging
   */
  const stopLogging = async () => {
    try {
      const result = await invoke("stop_location_logging");
      return result;
    } catch (error) {
      console.error("Failed to stop logging:", error);
      throw error;
    }
  };

  /**
   * Clear any errors
   */
  const clearError = () => {
    setStatus((prev) => ({ ...prev, error: null }));
  };

  return {
    // Status
    isEnabled: status.isEnabled,
    isInitialized: status.isInitialized,
    error: status.error,

    // Actions
    toggleAutoStart,
    checkLoggingStatus,
    startLogging,
    stopLogging,
    clearError,
  };
}

/**
 * Simplified hook for just enabling auto-start on app launch
 * Use this in your main app component for basic auto-start functionality
 */
export function useSimpleAutoStart() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const initializeAutoStart = async () => {
      try {
        // This will automatically start logging if auto-start is enabled
        await invoke("initialize_location_logger");

        if (mounted) {
          setIsInitialized(true);
          setError(null);

          console.info("Auto-start set to on");
        }
      } catch (err) {
        console.error("Auto-start initialization failed:", err);

        if (mounted) {
          setIsInitialized(true);
          setError(`Initialization failed: ${err}`);
        }
      }
    };

    initializeAutoStart();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    isInitialized,
    error,
  };
}
