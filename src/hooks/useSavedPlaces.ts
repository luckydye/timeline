import { useState, useEffect, useCallback } from "react";
import type { SavedPlacesCollection, SavedPlace } from "../types";

interface UseSavedPlacesState {
  savedPlaces: SavedPlace[];
  isLoading: boolean;
  error: string | null;
  totalPlaces: number;
}

interface UseSavedPlacesReturn extends UseSavedPlacesState {
  loadSavedPlaces: () => Promise<void>;
  clearError: () => void;
  filterPlaces: (searchTerm: string) => SavedPlace[];
  getPlacesByCountry: (countryCode: string) => SavedPlace[];
  refreshData: () => Promise<void>;
}

/**
 * Custom hook for managing saved places data
 * Loads saved places from the public JSON file and provides filtering capabilities
 */
export const useSavedPlaces = (): UseSavedPlacesReturn => {
  const [state, setState] = useState<UseSavedPlacesState>({
    savedPlaces: [],
    isLoading: false,
    error: null,
    totalPlaces: 0,
  });

  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  const loadSavedPlaces = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      console.log("useSavedPlaces: Loading saved places from JSON file");

      // Load the saved places JSON file from the public directory
      const response = await fetch('/Saved Places.json');

      if (!response.ok) {
        throw new Error(`Failed to load saved places: ${response.status} ${response.statusText}`);
      }

      const data: SavedPlacesCollection = await response.json();

      if (!data || data.type !== "FeatureCollection" || !Array.isArray(data.features)) {
        throw new Error("Invalid saved places data format");
      }

      // Filter out places with invalid coordinates (0,0)
      const validPlaces = data.features.filter(place => {
        const [lng, lat] = place.geometry.coordinates;
        return lat !== 0 || lng !== 0;
      });

      console.log("useSavedPlaces: Loaded places", {
        total: data.features.length,
        valid: validPlaces.length,
        filtered: data.features.length - validPlaces.length
      });

      setState(prev => ({
        ...prev,
        savedPlaces: validPlaces,
        totalPlaces: validPlaces.length,
        isLoading: false,
        error: null,
      }));

    } catch (error) {
      console.error("useSavedPlaces: Error loading saved places:", error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Failed to load saved places",
      }));
    }
  }, []);

  const refreshData = useCallback(async () => {
    await loadSavedPlaces();
  }, [loadSavedPlaces]);

  const filterPlaces = useCallback((searchTerm: string): SavedPlace[] => {
    if (!searchTerm.trim()) {
      return state.savedPlaces;
    }

    const term = searchTerm.toLowerCase();
    return state.savedPlaces.filter(place => {
      const location = place.properties.location;
      const comment = place.properties.Comment;

      return (
        location?.name?.toLowerCase().includes(term) ||
        location?.address?.toLowerCase().includes(term) ||
        comment?.toLowerCase().includes(term) ||
        location?.country_code?.toLowerCase().includes(term)
      );
    });
  }, [state.savedPlaces]);

  const getPlacesByCountry = useCallback((countryCode: string): SavedPlace[] => {
    return state.savedPlaces.filter(place =>
      place.properties.location?.country_code === countryCode
    );
  }, [state.savedPlaces]);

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
    refreshData,
  };
};
