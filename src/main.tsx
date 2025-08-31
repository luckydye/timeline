import { useState, useEffect, useRef } from "react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@sv/elements";
import "./components/drawer.js";
import "./main.css";

// Import hooks and components
import { useAuth } from "./hooks/useAuth";
import { useLocationData } from "./hooks/useLocationData";
import { AuthStatus } from "./components/auth/AuthStatus";
import { AuthModal } from "./components/auth/AuthModal";
import { MapComponent } from "./components/map/MapComponent";
import { LocationControls } from "./components/ui/LocationControls";
import { LoadingOverlay } from "./components/ui/LoadingOverlay";
import { ErrorMessage } from "./components/ui/ErrorMessage";

/**
 * Main application component for Location History Viewer
 * Integrates authentication, location data management, and map visualization
 */
function LocationHistoryApp() {
  const [showAuthModal, setShowAuthModal] = useState(false);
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

  // Show auth modal when authentication is required or user is not authenticated
  useEffect(() => {
    if (!isAuthenticated && !authLoading) {
      setShowAuthModal(true);
    } else if (isAuthenticated) {
      setShowAuthModal(false);
    }
  }, [isAuthenticated, authLoading]);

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
        isVisible={authLoading || dataLoading}
        message={
          authLoading ? "Authenticating..." : "Loading location history..."
        }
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
