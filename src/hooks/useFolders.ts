import { useState, useCallback, useEffect } from "react";
import type { RouteFolder, SavedRoute } from "../types";

const FOLDERS_STORAGE_KEY = "location_history_route_folders";

/**
 * Hook for managing route folders stored in localStorage
 * Provides functionality to create, update, delete, and manage folders
 */
export function useFolders() {
  const [folders, setFolders] = useState<RouteFolder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Load all folders from localStorage
   */
  const loadFolders = useCallback(() => {
    try {
      setIsLoading(true);
      setError(null);

      const stored = localStorage.getItem(FOLDERS_STORAGE_KEY);
      if (stored) {
        const folderData = JSON.parse(stored) as RouteFolder[];
        setFolders(folderData);
      } else {
        setFolders([]);
      }
    } catch (err) {
      console.error("Error loading folders:", err);
      setError("Failed to load folders");
      setFolders([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load folders from localStorage on mount
  useEffect(() => {
    loadFolders();
  }, [loadFolders]);

  /**
   * Save folders to localStorage
   */
  const saveFoldersToStorage = useCallback((foldersData: RouteFolder[]) => {
    try {
      localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(foldersData));
      setFolders(foldersData);
    } catch (err) {
      console.error("Error saving folders to storage:", err);
      setError("Failed to save folders to storage");
      throw err;
    }
  }, []);

  /**
   * Create a new folder
   */
  const createFolder = useCallback(
    async (name: string, description?: string, color?: string): Promise<string> => {
      try {
        setIsLoading(true);
        setError(null);

        if (!name.trim()) {
          throw new Error("Folder name is required");
        }

        // Check if folder name already exists
        const existingFolder = folders.find(
          (folder) => folder.name.toLowerCase() === name.trim().toLowerCase()
        );
        if (existingFolder) {
          throw new Error("A folder with this name already exists");
        }

        const newFolder: RouteFolder = {
          id: `folder_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: name.trim(),
          description: description?.trim(),
          color: color || "#3B82F6", // Default blue color
          createdAt: new Date().toISOString(),
          routeCount: 0,
        };

        const updatedFolders = [...folders, newFolder];
        await saveFoldersToStorage(updatedFolders);

        return newFolder.id;
      } catch (err) {
        console.error("Error creating folder:", err);
        const errorMessage =
          err instanceof Error ? err.message : "Failed to create folder";
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [folders, saveFoldersToStorage]
  );

  /**
   * Update an existing folder
   */
  const updateFolder = useCallback(
    async (
      folderId: string,
      updates: Partial<Pick<RouteFolder, "name" | "description" | "color">>
    ): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        // If updating name, check for duplicates
        if (updates.name) {
          const existingFolder = folders.find(
            (folder) =>
              folder.id !== folderId &&
              folder.name.toLowerCase() === updates.name!.trim().toLowerCase()
          );
          if (existingFolder) {
            throw new Error("A folder with this name already exists");
          }
        }

        const updatedFolders = folders.map((folder) => {
          if (folder.id === folderId) {
            return {
              ...folder,
              ...updates,
              name: updates.name?.trim() || folder.name,
              description: updates.description?.trim(),
            };
          }
          return folder;
        });

        await saveFoldersToStorage(updatedFolders);
      } catch (err) {
        console.error("Error updating folder:", err);
        const errorMessage =
          err instanceof Error ? err.message : "Failed to update folder";
        setError(errorMessage);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [folders, saveFoldersToStorage]
  );

  /**
   * Delete a folder
   */
  const deleteFolder = useCallback(
    async (folderId: string): Promise<void> => {
      try {
        setIsLoading(true);
        setError(null);

        const updatedFolders = folders.filter((folder) => folder.id !== folderId);
        await saveFoldersToStorage(updatedFolders);
      } catch (err) {
        console.error("Error deleting folder:", err);
        setError("Failed to delete folder");
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [folders, saveFoldersToStorage]
  );

  /**
   * Update route count for a folder (usually called after route operations)
   */
  const updateFolderRouteCount = useCallback(
    async (folderId: string, newCount: number): Promise<void> => {
      try {
        const updatedFolders = folders.map((folder) => {
          if (folder.id === folderId) {
            return { ...folder, routeCount: newCount };
          }
          return folder;
        });

        await saveFoldersToStorage(updatedFolders);
      } catch (err) {
        console.error("Error updating folder route count:", err);
        // Don't throw here as this is usually called as a side effect
      }
    },
    [folders, saveFoldersToStorage]
  );

  /**
   * Get a folder by ID
   */
  const getFolderById = useCallback(
    (folderId: string): RouteFolder | undefined => {
      return folders.find((folder) => folder.id === folderId);
    },
    [folders]
  );

  /**
   * Get all routes in a specific folder (requires routes data)
   */
  const getRoutesInFolder = useCallback(
    (folderId: string, allRoutes: SavedRoute[]): SavedRoute[] => {
      return allRoutes.filter((route) => route.folderId === folderId);
    },
    []
  );

  /**
   * Get routes that are not in any folder
   */
  const getUncategorizedRoutes = useCallback(
    (allRoutes: SavedRoute[]): SavedRoute[] => {
      return allRoutes.filter((route) => !route.folderId);
    },
    []
  );

  /**
   * Clear all folders
   */
  const clearAllFolders = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      localStorage.removeItem(FOLDERS_STORAGE_KEY);
      setFolders([]);
    } catch (err) {
      console.error("Error clearing folders:", err);
      setError("Failed to clear folders");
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

  /**
   * Get folder statistics
   */
  const getFolderStats = useCallback(() => {
    return {
      totalFolders: folders.length,
      totalRoutes: folders.reduce((sum, folder) => sum + folder.routeCount, 0),
    };
  }, [folders]);

  return {
    folders,
    isLoading,
    error,
    createFolder,
    updateFolder,
    deleteFolder,
    updateFolderRouteCount,
    getFolderById,
    getRoutesInFolder,
    getUncategorizedRoutes,
    clearAllFolders,
    clearError,
    reloadFolders: loadFolders,
    getFolderStats,
  };
}
