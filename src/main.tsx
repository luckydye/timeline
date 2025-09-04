import React, { useState, useEffect, useRef } from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@sv/elements";
import "./components/drawer.js";
import "./main.css";
import { useAuth } from "./hooks/useAuth";
import { useLocationData } from "./hooks/useLocationData";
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
import { ErrorMessage } from "./components/ErrorMessage";
import {
  BottomDrawer,
  CalendarIcon,
  RoutesIcon,
} from "./components/BottomDrawer";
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
import { API_CONFIG } from "./config.js";
import { UserProfileIcons } from "./components/UserProfileIcons.js";

// Icon for Saved Routes tab
const SavedIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-label="Routes"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
    />
  </svg>
);

// Icon for Saved Places tab
const PlacesIcon: React.FC = () => (
  <svg
    className="w-5 h-5"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-label="Places"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25s-7.5-4.108-7.5-11.25a7.5 7.5 0 1115 0z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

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
  const hasLoadedInitialData = useRef(false);
  const mapRef = useRef<MapComponentRef>(null);

  // Authentication hook
  const {
    isAuthenticated,
    token,
    user,
    isLoading: authLoading,
    error: authError,
    login,
    loginWithApiKey,
    logout,
    clearError: clearAuthError,
  } = useAuth();

  // Location data hook
  const {
    data: locationData,
    isLoading: dataLoading,
    error: dataError,
    stats: locationStats,
    loadLocationData,
    clearData,
    clearError: clearDataError,
  } = useLocationData();

  // Locations data hook
  const { loadLocations, data: locationsData } = useLocations();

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
  const { data: positionData, loadPositionData } = useLatestPosition();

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

  // Clear location data when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      clearData();
    }
  }, [isAuthenticated, clearData]);

  // Handle logout
  const handleLogout = () => {
    logout();
    clearData();
  };

  // Handle date changes from controls
  const handleDateChange = (fromDate?: Date, toDate?: Date) => {
    if (isAuthenticated && token && fromDate && toDate) {
      loadLocationData(fromDate, toDate, token);
    }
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
  const handleUserProfileClick = () => {
    if (mapRef.current) {
      mapRef.current.centerToUserPosition();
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
    window.open(url, "_blank");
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
    clearAuthError();
  };

  // Load initial data when authentication is successful
  useEffect(() => {
    if (isAuthenticated && token && !hasLoadedInitialData.current) {
      hasLoadedInitialData.current = true;
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const today = new Date();
      loadLocationData(yesterday, today, token);
      loadPositionData(token);
    }
  }, [isAuthenticated, token, loadLocationData, loadPositionData]);

  useEffect(() => {
    if (token) loadPositionData(token);

    const int = setInterval(() => {
      if (token) loadPositionData(token);
    }, 1000 * 60);

    return () => {
      clearInterval(int);
    };
  }, [loadPositionData, token]);

  // Reset the initial data flag when user logs out
  useEffect(() => {
    if (!isAuthenticated) {
      hasLoadedInitialData.current = false;
    }
  }, [isAuthenticated]);

  // Show initial loading screen during app startup
  if (initialLoad) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center z-50">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 mx-auto"></div>
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-blue-600 mx-auto absolute top-0 left-1/2 -translate-x-1/2"></div>
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-gray-800">
              Location History
            </h1>
            <p className="text-sm text-gray-600">
              Initializing your journey...
            </p>
          </div>
        </div>
      </div>
    );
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
      {/* Mobile-optimized Authentication Status */}
      <AuthStatus
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={handleLogout}
      />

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
      <BottomDrawer tabs={drawerTabs} initialTab="dates" />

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
        onApiKeyLogin={loginWithApiKey}
        isLoading={authLoading}
        error={authError}
      />

      {/* Error Messages */}
      {authError && !showAuthModal && (
        <ErrorMessage error={authError} onClose={clearAuthError} />
      )}

      {dataError && <ErrorMessage error={dataError} onClose={clearDataError} />}

      {savedPlacesError && (
        <ErrorMessage
          error={savedPlacesError}
          onClose={() => {
            /* savedPlaces error handling is done in the component */
          }}
        />
      )}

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
