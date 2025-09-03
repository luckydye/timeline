import { useState, useCallback, useEffect } from "react";
import type { SavedRoute, LocationPoint } from "../types";

const STORAGE_KEY = "location_history_saved_routes";

/**
 * Hook for managing saved favorite routes stored in localStorage
 * Provides functionality to save, load, delete, and manage route data
 */
export function useSavedRoutes() {
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load all saved routes from localStorage
   */
  const loadSavedRoutes = useCallback(() => {
    try {
      setIsLoading(true);
      setError(null);

      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const routes = JSON.parse(stored) as SavedRoute[];
        setSavedRoutes(routes);
      } else {
        setSavedRoutes([]);
      }
    } catch (err) {
      console.error("Error loading saved routes:", err);
      setError("Failed to load saved routes");
      setSavedRoutes([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load saved routes from localStorage on mount
  useEffect(() => {
    loadSavedRoutes();
  }, [loadSavedRoutes]);

  /**
   * Save routes to localStorage
   */
  const saveRoutesToStorage = useCallback((routes: SavedRoute[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
      setSavedRoutes(routes);
    } catch (err) {
      console.error("Error saving routes to storage:", err);
      setError("Failed to save routes to storage");
      throw err;
    }
  }, []);

  /**
   * Calculate basic route statistics
   */
  const calculateRouteStats = useCallback((locationData: LocationPoint[]) => {
    if (locationData.length < 2) {
      return { distance: 0, duration: 0 };
    }

    let totalDistance = 0;
    let duration = 0;

    // Calculate total distance using Haversine formula
    for (let i = 1; i < locationData.length; i++) {
      const prev = locationData[i - 1];
      const curr = locationData[i];

      if (!prev || !curr) continue;

      const R = 6371; // Earth's radius in km
      const dLat = ((curr.lat - prev.lat) * Math.PI) / 180;
      const dLng = ((curr.lng - prev.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((prev.lat * Math.PI) / 180) *
          Math.cos((curr.lat * Math.PI) / 180) *
          Math.sin(dLng / 2) *
          Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      totalDistance += R * c;
    }

    // Calculate duration from first to last timestamp
    const firstPoint = locationData[0];
    const lastPoint = locationData[locationData.length - 1];
    if (firstPoint && lastPoint) {
      const startTime = new Date(firstPoint.timestamp).getTime();
      const endTime = new Date(lastPoint.timestamp).getTime();
      duration = (endTime - startTime) / (1000 * 60); // Convert to minutes
    }

    return {
      distance: Math.round(totalDistance * 100) / 100, // Round to 2 decimal places
      duration: Math.round(duration),
    };
  }, []);

  /**
   * Save a new route
   */
  const saveRoute = useCallback(
    async (
      name: string,
      locationData: LocationPoint[],
      description?: string,
      folderId?: string,
    ): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        if (!name.trim()) {
          throw new Error("Route name is required");
        }

        if (!locationData || locationData.length === 0) {
          throw new Error("Location data is required");
        }

        // Calculate route statistics
        const stats = calculateRouteStats(locationData);

        const newRoute: SavedRoute = {
          id: `route_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: name.trim(),
          description: description?.trim(),
          locationData: JSON.stringify(locationData),
          createdAt: new Date().toISOString(),
          distance: stats.distance,
          duration: stats.duration,
          folderId: folderId,
        };

        const updatedRoutes = [...savedRoutes, newRoute];
        await saveRoutesToStorage(updatedRoutes);
      } catch (err) {
        console.error("Error saving route:", err);
        const errorMessage =
          err instanceof Error ? err.message : "Failed to save route";
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [savedRoutes, saveRoutesToStorage, calculateRouteStats],
  );

  /**
   * Delete a saved route
   */
  const deleteRoute = useCallback(
    async (routeId: string): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        const updatedRoutes = savedRoutes.filter(
          (route) => route.id !== routeId,
        );
        await saveRoutesToStorage(updatedRoutes);
      } catch (err) {
        console.error("Error deleting route:", err);
        setError("Failed to delete route");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [savedRoutes, saveRoutesToStorage],
  );

  /**
   * Get location data from a saved route
   */
  const getRouteLocationData = useCallback(
    (route: SavedRoute): LocationPoint[] => {
      try {
        return JSON.parse(route.locationData) as LocationPoint[];
      } catch (err) {
        console.error("Error parsing route location data:", err);
        setError("Failed to parse route data");
        return [];
      }
    },
    [],
  );

  /**
   * Update an existing route
   */
  const updateRoute = useCallback(
    async (
      routeId: string,
      updates: Partial<Pick<SavedRoute, "name" | "description" | "folderId">>,
    ): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        const updatedRoutes = savedRoutes.map((route) => {
          if (route.id === routeId) {
            return { ...route, ...updates };
          }
          return route;
        });

        await saveRoutesToStorage(updatedRoutes);
      } catch (err) {
        console.error("Error updating route:", err);
        setError("Failed to update route");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [savedRoutes, saveRoutesToStorage],
  );

  /**
   * Clear all saved routes
   */
  const clearAllRoutes = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      localStorage.removeItem(STORAGE_KEY);
      setSavedRoutes([]);
    } catch (err) {
      console.error("Error clearing routes:", err);
      setError("Failed to clear routes");
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Clear any error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    savedRoutes,
    isLoading,
    error,
    saveRoute,
    deleteRoute,
    updateRoute,
    getRouteLocationData,
    clearAllRoutes,
    clearError,
    reloadRoutes: loadSavedRoutes,
    /**
     * Move route to a different folder
     */
    moveRouteToFolder: useCallback(
      async (routeId: string, folderId?: string): Promise<void> => {
        return updateRoute(routeId, { folderId });
      },
      [updateRoute],
    ),
    /**
     * Get routes in a specific folder
     */
    getRoutesByFolder: useCallback(
      (folderId?: string): SavedRoute[] => {
        if (folderId) {
          return savedRoutes.filter((route) => route.folderId === folderId);
        } else {
          // Return uncategorized routes (routes without a folder)
          return savedRoutes.filter((route) => !route.folderId);
        }
      },
      [savedRoutes],
    ),
    /**
     * Get folder statistics
     */
    getFolderRouteCount: useCallback(
      (folderId: string): number => {
        return savedRoutes.filter((route) => route.folderId === folderId)
          .length;
      },
      [savedRoutes],
    ),
  };
}
