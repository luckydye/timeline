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
import { LoadingOverlay } from "./components/LoadingOverlay";
import { ErrorMessage } from "./components/ErrorMessage";

/**
 * Main application component for Location History Viewer
 * Integrates authentication, location data management, and map visualization
 */
function LocationHistoryApp() {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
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
      <div className="fixed inset-0 bg-gray-50 flex items-center justify-center z-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading Location History...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen">
      {/* Authentication Status */}
      <AuthStatus
        isAuthenticated={isAuthenticated}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Map Container */}
      <div className="w-full h-full relative z-0">
        <MapComponent locationData={locationData} />
      </div>

      {/* Location Controls */}
      <LocationControls
        onDateChange={handleDateChange}
        isLoading={dataLoading}
        stats={stats}
      />

      {/* Loading Overlay */}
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
      <ErrorMessage
        error={authError && !showAuthModal ? authError : null}
        onClose={clearAuthError}
      />

      <ErrorMessage error={dataError} onClose={clearDataError} />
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
