import { useState, useEffect, useRef } from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@sv/elements";
import "./components/drawer.js";
import "./main.css";

// Import hooks and components
import { useAuth } from "./hooks/useAuth";
import { useLocationData } from "./hooks/useLocationData";
import { AuthStatus } from "./components/AuthStatus";
import { AuthModal } from "./components/AuthModal";
import { MapComponent } from "./components/MapComponent";
import { LocationControls } from "./components/LocationControls";
import { LocationStats } from "./components/LocationStats";
import { MapSettings } from "./components/MapSettings";
import { LoadingOverlay } from "./components/LoadingOverlay";
import { ErrorMessage } from "./components/ErrorMessage";
import {
  BottomDrawer,
  CalendarIcon,
  StatsIcon,
  SettingsIcon,
} from "./components/BottomDrawer";

/**
 * Main application component for Location History Viewer
 * Features mobile-first design with bottom drawer navigation
 */
function LocationHistoryApp() {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [mapSettings, setMapSettings] = useState({});
  const hasLoadedInitialData = useRef(false);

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
    stats,
    loadLocationData,
    clearData,
    clearError: clearDataError,
  } = useLocationData();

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

  // Handle map settings changes
  const handleMapSettingChange = (setting: string, value: any) => {
    setMapSettings((prev) => ({ ...prev, [setting]: value }));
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
    }
  }, [isAuthenticated, token, loadLocationData]);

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
      component: (
        <LocationControls
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          stats={stats}
        />
      ),
    },
    {
      id: "stats",
      label: "Stats",
      icon: <StatsIcon />,
      badge:
        locationData.length > 0 ? Math.min(locationData.length, 99) : undefined,
      component: (
        <LocationStats
          locationData={locationData}
          isLoading={dataLoading}
          stats={stats}
        />
      ),
    },
    {
      id: "settings",
      label: "Settings",
      icon: <SettingsIcon />,
      component: <MapSettings onSettingChange={handleMapSettingChange} />,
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

      {/* Full-screen Map Container */}
      <div className="absolute inset-0 z-0">
        <MapComponent
          locationData={locationData}
          settings={mapSettings}
          className="w-full h-full"
        />
      </div>

      {/* Mobile Bottom Drawer */}
      <BottomDrawer tabs={drawerTabs} initialTab="dates" />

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

      {/* Floating Action Elements for Mobile */}
      {isAuthenticated && locationData.length > 0 && (
        <div className="fixed top-20 right-4 z-40 space-y-2">
          {/* Quick Stats Mini Card */}
          <div className="bg-white/90 backdrop-blur-sm rounded-xl p-3 shadow-lg border border-gray-200/50 max-w-[140px]">
            <div className="text-xs text-gray-600">Total Points</div>
            <div className="text-lg font-bold text-gray-800">
              {locationData.length.toLocaleString()}
            </div>
          </div>
        </div>
      )}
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
