import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@sv/elements";
import "./components/drawer.js";
import "./main.css";
import { useAuth } from "./hooks/useAuth";
import { useLocationHistoryData } from "./hooks/useLocationHistoryData";
import type { LocationPoint } from "./types";
import type { DetectedRoute } from "./utils/routeUtils";
import { AuthStatus } from "./components/AuthStatus";
import { AuthModal } from "./components/AuthModal";
import { MapComponent, type MapComponentRef } from "./components/MapComponent";
import { LocationControls } from "./components/LocationControls";
import { SavedRoutes } from "./components/SavedRoutes";
import { CurrentRoutes } from "./components/CurrentRoutes";
import { useSavedRoutes } from "./hooks/useSavedRoutes";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { MainDrawer } from "./components/MainDrawer";
import { LocationLogger } from "./components/LocationLogger";
import { useLatestPosition } from "./hooks/useLatestPosition.js";
import {
  detectRoutes,
  formatTime,
  generateGoogleMapsUrl,
} from "./utils/routeUtils";
import { shouldDisplayRoute } from "./config/routeConfig";
import { QuickAccessMenu } from "./components/QuickAccessMenu";
import { ToastContainer, useToast } from "./components/Toast";
import { SavedPlaces } from "./components/SavedPlaces";
import { useSavedPlaces } from "./hooks/useSavedPlaces";
import type { UnifiedPlace } from "./types";
import { useLocations } from "./hooks/useLocations.js";
import { UserProfileIcons } from "./components/UserProfileIcons.js";
import {
  SavedIcon,
  PlacesIcon,
  CalendarIcon,
  RoutesIcon,
  LocationLoggerIcon,
} from "./components/Icons.jsx";
import { openUrl } from "@tauri-apps/plugin-opener";

/**
 * Main application component for Location History Viewer
 * Features mobile-first design with bottom drawer navigation
 */

function LocationHistoryApp() {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [mapSettings] = useState({});
  const [highlightedRoute, setHighlightedRoute] =
    useState<DetectedRoute | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<UnifiedPlace | null>(null);
  const mapRef = useRef<MapComponentRef>(null);

  // Authentication hook
  const {
    isAuthenticated,
    token,
    user,
    isLoading: authLoading,
    error: authError,
    login,
    logout,
    clearError: clearAuthError,
  } = useAuth();

  // Location data hook
  const {
    data: locationData,
    isLoading: dataLoading,
    error: dataError,
    stats: locationStats,
    loadLocationHistoryData,
    clearData,
    clearError: clearDataError,
  } = useLocationHistoryData();

  // Locations data hook
  const { loadLocations, data: locationsData } = useLocations();

  const deviceId = useMemo(() => {
    return locationsData.find((loc) => {
      return loc.user?.id === user?.id;
    })?.device;
  }, [locationsData, user]);

  useEffect(() => {
    loadLocations(token || undefined);
  }, [token, loadLocations]);

  // Calculate detected routes for badge count
  const detectedRoutes = React.useMemo(() => {
    if (locationData.length === 0) return [];
    const allRoutes = detectRoutes(locationData);
    // Filter out routes with low efficiency (likely GPS drift or stationary periods)
    return allRoutes.filter((route) => shouldDisplayRoute(route.efficiency));
  }, [locationData]);

  // Location data hook
  const { data: positionData, loadPositionData: loadLatestPosition } =
    useLatestPosition();

  // Saved routes hook
  const {
    savedRoutes,
    saveRoute,
    isLoading: savedRoutesLoading,
    error: savedRoutesError,
  } = useSavedRoutes();

  // Toast notifications hook
  const { toasts, removeToast, showSuccess, showError, showWarning } =
    useToast();

  // Saved places hook
  const {
    allPlaces,
    isLoading: savedPlacesLoading,
    error: savedPlacesError,
    stats: placesStats,
  } = useSavedPlaces();

  // Show error toasts when errors occur (only show auth errors when modal is closed)
  React.useEffect(() => {
    if (authError && !showAuthModal) {
      showError(authError);
      clearAuthError();
    }
  }, [authError, showAuthModal, showError, clearAuthError]);

  React.useEffect(() => {
    if (dataError) {
      showError(dataError);
      clearDataError();
    }
  }, [dataError, showError, clearDataError]);

  React.useEffect(() => {
    if (savedPlacesError) {
      showError(savedPlacesError);
    }
  }, [savedPlacesError, showError]);

  React.useEffect(() => {
    if (savedRoutesError) {
      showError(savedRoutesError);
    }
  }, [savedRoutesError, showError]);

  // Handle initial app loading and auth modal visibility
  useEffect(() => {
    // On first load with auth loading, keep initial load state
    if (initialLoad && authLoading) {
      return;
    }

    // Once auth check is complete, end initial load state
    if (initialLoad && !authLoading) {
      setInitialLoad(false);
    }

    // Show auth modal only after initial load is complete
    if (!initialLoad && !authLoading) {
      setShowAuthModal(!isAuthenticated);
    }
  }, [isAuthenticated, authLoading, initialLoad]);

  // Handle logout
  const handleLogout = () => {
    logout();
    clearData();
  };

  // Handle loading a saved route
  const handleLoadSavedRoute = (
    locationData: LocationPoint[],
    savedRoute?: any,
  ) => {
    if (locationData.length > 0 && savedRoute) {
      // Generate a consistent color based on route ID
      const generateRouteColor = (id: string): string => {
        const colors = [
          "#e74c3c", // red
          "#9b59b6", // purple
          "#3498db", // blue
          "#1abc9c", // teal
          "#f39c12", // orange
          "#27ae60", // green
          "#e67e22", // carrot
          "#8e44ad", // violet
        ];
        let hash = 0;
        for (let i = 0; i < id.length; i++) {
          hash = ((hash << 5) - hash + id.charCodeAt(i)) & 0xffffffff;
        }
        return colors[Math.abs(hash) % colors.length];
      };

      // Convert SavedRoute to DetectedRoute for map highlighting
      const detectedRoute: DetectedRoute = {
        id: `loaded_${savedRoute.id}_${Date.now()}`,
        points: locationData,
        startTime: locationData[0].timestamp,
        endTime: locationData[locationData.length - 1].timestamp,
        distance: savedRoute.distance || 0,
        duration: savedRoute.duration || 0,
        averageSpeed:
          savedRoute.distance && savedRoute.duration
            ? savedRoute.distance / (savedRoute.duration / 60)
            : 0,
        color: generateRouteColor(savedRoute.id),
      };

      // Highlight the loaded route on the map
      setHighlightedRoute(detectedRoute);
      console.log(
        "Loaded saved route:",
        savedRoute.name,
        "with",
        locationData.length,
        "points",
      );
    }
  };

  // Handle route highlighting
  const handleRouteHighlight = (route: DetectedRoute | null) => {
    setHighlightedRoute(route);
    console.log("Highlighting route:", route?.id || "none");
    // Clear selected place when highlighting a route
    if (route) {
      setSelectedPlace(null);
    }
  };

  // Handle place selection
  const handlePlaceSelect = (place: UnifiedPlace | null) => {
    setSelectedPlace(place);
    // Clear highlighted route when selecting a place
    if (place) {
      setHighlightedRoute(null);
    }
    console.log("Selected place:", place?.name || "none");
  };

  // Handle user profile icon click to focus on user position
  // This function is called when a user clicks on their profile icon in the UserProfileIcons component
  // It uses the MapComponent ref to trigger the centerToUserPosition function, which focuses the map
  // on the user's current location (avatar marker) with a smooth flyTo animation
  const handleUserProfileClick = (person) => {
    if (mapRef.current) {
      mapRef.current.centerToUserPosition(person);
    }
  };

  // Quick Access Menu Handlers
  const handleSaveRoute = (route: DetectedRoute) => {
    const routeName = `Route ${new Date(route.startTime).toLocaleDateString()}`;
    const routeDescription = `${route.distance.toFixed(2)}km route from ${formatTime(route.startTime)} to ${formatTime(route.endTime)}`;

    try {
      saveRoute(
        routeName,
        highlightedRoute.points,
        routeDescription,
        undefined,
      );

      showSuccess(`Route "${routeName}" saved successfully!`);
    } catch (error) {
      console.error("Error saving route:", error);
      showError("Failed to save route. Please try again.");
    }
  };

  const handleOpenRouteNavigation = () => {
    const url = generateGoogleMapsUrl(highlightedRoute);
    openUrl(url);
  };

  const handleShareLocation = () => {
    if (locationData.length === 0) return;

    const shareData = {
      title: "Location History",
      text: `My location history with ${locationData.length} data points`,
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare(shareData)) {
      navigator.share(shareData).catch((err) => {
        console.error("Error sharing:", err);
        showError("Failed to share location. Copying to clipboard instead.");
        fallbackShare();
      });
    } else {
      fallbackShare();
    }

    function fallbackShare() {
      const shareText = `Check out my location history: ${locationData.length} data points from ${formatTime(locationData[0]?.timestamp)} to ${formatTime(locationData[locationData.length - 1]?.timestamp)}`;

      if (navigator.clipboard) {
        navigator.clipboard
          .writeText(shareText)
          .then(() => {
            showSuccess("Location summary copied to clipboard!");
          })
          .catch(() => {
            showError("Failed to copy to clipboard. Please copy manually.");
            promptForCopy(shareText);
          });
      } else {
        promptForCopy(shareText);
      }
    }

    function promptForCopy(text: string) {
      prompt("Copy this text to share your location history:", text);
    }
  };

  // Handle authentication modal close
  const handleAuthModalClose = () => {
    setShowAuthModal(false);
  };

  const yesterday = new Date();
  yesterday.setHours(0);
  yesterday.setMinutes(0);
  const today = new Date();
  today.setHours(24);
  today.setMinutes(0);

  const [fromDate, setFromDate] = useState<Date>(yesterday);
  const [toDate, setToDate] = useState<Date>(today);

  // Handle date changes from controls
  const handleDateChange = (fromDate?: Date, toDate?: Date) => {
    setFromDate(fromDate || yesterday);
    setToDate(toDate || today);
  };

  // Load data on params changes
  useEffect(() => {
    if (isAuthenticated && token && deviceId) {
      loadLocationHistoryData(fromDate, toDate, deviceId);
      loadLatestPosition(deviceId);
    }
  }, [
    isAuthenticated,
    token,
    loadLocationHistoryData,
    loadLatestPosition,
    deviceId,
    fromDate,
    toDate,
  ]);

  useEffect(() => {
    if (token) loadLatestPosition(token);

    const int = setInterval(() => {
      if (token) loadLatestPosition(token);
    }, 1000 * 60);

    return () => {
      clearInterval(int);
    };
  }, [loadLatestPosition, token]);

  // Show initial loading screen during app startup
  if (initialLoad) {
    return <LoadingOverlay isVisible />;
  }

  // Define drawer tabs
  const drawerTabs = [
    {
      id: "dates",
      label: "Dates",
      icon: <CalendarIcon />,
      badge: undefined,
      component: (
        <LocationControls
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          stats={locationStats}
          locationData={locationData}
        />
      ),
    },
    {
      id: "logger",
      label: "Logger",
      icon: <LocationLoggerIcon />,
      badge: undefined,
      component: <LocationLogger />,
    },
    {
      id: "routes",
      label: "Routes",
      icon: <RoutesIcon />,
      badge: detectedRoutes.length > 0 ? detectedRoutes.length : undefined,
      component: (
        <CurrentRoutes
          locationData={locationData}
          onRouteSelect={handleRouteHighlight}
          selectedRoute={highlightedRoute}
          highlightedRoute={highlightedRoute}
        />
      ),
    },
    {
      id: "saved",
      label: "Saved",
      icon: <SavedIcon />,
      badge: savedRoutes.length > 0 ? savedRoutes.length : undefined,
      component: (
        <SavedRoutes
          currentLocationData={locationData}
          highlightedRoute={highlightedRoute}
          onLoadRoute={handleLoadSavedRoute}
          onRouteHighlight={handleRouteHighlight}
        />
      ),
    },
    {
      id: "places",
      label: "Places",
      icon: <PlacesIcon />,
      badge: placesStats.total > 0 ? placesStats.total : undefined,
      component: (
        <SavedPlaces
          onPlaceSelect={handlePlaceSelect}
          selectedPlace={selectedPlace}
        />
      ),
    },
  ];

  return (
    <div className="relative w-full h-screen bg-gray-50">
      {/* User Profile Icons - displays user avatars in top-right, clicking focuses map on user position */}
      <UserProfileIcons
        locations={locationsData}
        onUserIconClick={handleUserProfileClick}
      />

      {/* Full-screen Map Container with ref to enable programmatic control */}
      <div className="absolute inset-0 z-0">
        <MapComponent
          ref={mapRef}
          locationData={locationData}
          locations={locationsData}
          onPersonClick={console.log}
          position={positionData}
          highlightedRoute={highlightedRoute || undefined}
          savedPlaces={allPlaces}
          selectedPlace={selectedPlace}
          onPlaceClick={handlePlaceSelect}
          settings={mapSettings}
          className="w-full h-full"
        />
      </div>

      {/* Mobile Bottom Drawer */}
      <MainDrawer tabs={drawerTabs} initialTab="dates" />

      {/* Quick Access Menu */}
      <QuickAccessMenu
        locationData={locationData}
        selectedRoute={highlightedRoute}
        isLoading={dataLoading}
        onSaveRoute={handleSaveRoute}
        onClearData={() => setHighlightedRoute(null)}
        onFocusOnRoute={handleOpenRouteNavigation}
        onShareLocation={handleShareLocation}
      />

      {/* Loading Overlay for Data */}
      <LoadingOverlay
        isVisible={dataLoading}
        message="Loading location history..."
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={handleAuthModalClose}
        onLogin={login}
        isLoading={authLoading}
        error={authError}
      />

      {/* Mobile-optimized Authentication Status */}
      <AuthStatus
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={handleLogout}
      />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onRemoveToast={removeToast} />
    </div>
  );
}

// Render the application
const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Failed to find the root element");

createRoot(rootElement).render(
  <StrictMode>
    <LocationHistoryApp />
  </StrictMode>,
);
