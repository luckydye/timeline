import React, { useState, useEffect } from "react";
import type { LocationPoint } from "../hooks/useLocationData";

interface MapControlsProps {
  locationData: LocationPoint[];
  onCenterToLatest: () => void;
  onToggleCompass: () => void;
  onFitToBounds: () => void;
  isCompassEnabled: boolean;
  currentBearing?: number;
  isCentering?: boolean;
  isFittingBounds?: boolean;
  isMapLoaded?: boolean;
  className?: string;
}

/**
 * Map controls component that provides buttons for centering to latest location
 * and toggling compass/orientation mode
 */
export const MapControls: React.FC<MapControlsProps> = ({
  locationData,
  onCenterToLatest,
  onToggleCompass,
  onFitToBounds,
  isCompassEnabled,
  currentBearing = 0,
  isCentering = false,
  isFittingBounds = false,
  isMapLoaded = true,
  className = "",
}) => {
  const [isPressed, setIsPressed] = useState<string | null>(null);

  const hasLocationData = locationData && locationData.length > 0;

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only trigger shortcuts when not typing in an input
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (event.key) {
        case "l":
        case "L":
          if (hasLocationData) {
            handleCenterPress();
          }
          break;
        case "c":
        case "C":
          handleCompassPress();
          break;
        case "f":
        case "F":
          if (hasLocationData) {
            handleFitToBoundsPress();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasLocationData]);

  const handleCenterPress = () => {
    console.log("MapControls: Center button pressed", {
      hasLocationData,
      locationDataLength: locationData.length,
    });
    if (!hasLocationData) return;
    setIsPressed("center");
    onCenterToLatest();
    setTimeout(() => setIsPressed(null), 150);
  };

  const handleCompassPress = () => {
    console.log("MapControls: Compass button pressed", { isCompassEnabled });
    setIsPressed("compass");
    onToggleCompass();
    setTimeout(() => setIsPressed(null), 150);
  };

  const handleFitToBoundsPress = () => {
    console.log("MapControls: FitToBounds button pressed", {
      hasLocationData,
      locationDataLength: locationData.length,
    });
    if (!hasLocationData) return;
    setIsPressed("fitBounds");
    onFitToBounds();
    setTimeout(() => setIsPressed(null), 150);
  };

  // Don't show controls if map is not loaded
  if (!isMapLoaded) {
    return (
      <div className={`fixed top-12 left-4 z-20`}>
        <div className="w-10 h-10 md:w-12 md:h-12 bg-white/95 rounded-xl shadow-md border border-gray-200/80 flex items-center justify-center backdrop-blur-sm">
          <svg
            className="w-4 h-4 md:w-5 md:h-5 text-gray-400 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              className="opacity-25"
            />
            <path
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              className="opacity-75"
            />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className={`fixed top-12 left-4 z-20 flex flex-col gap-2 md:gap-3`}>
      {/* Center to Latest Location Button */}
      <button
        onClick={handleCenterPress}
        disabled={!hasLocationData}
        className={`
          w-11 h-11 md:w-12 md:h-12 bg-white rounded-xl shadow-md border border-gray-200/80
          flex items-center justify-center transition-all duration-200
          backdrop-blur-sm bg-white/95 touch-manipulation
          ${
            !hasLocationData
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-gray-50 hover:shadow-lg active:scale-95 md:hover:scale-105"
          }
          ${isPressed === "center" || isCentering ? "scale-95 bg-gray-100" : ""}
          ${isCentering ? "animate-pulse shadow-blue-200" : ""}
        `}
        title="Center to latest location (L)"
        aria-label="Center map to latest location. Keyboard shortcut: L"
      >
        {isCentering ? (
          <svg
            className="w-4 h-4 md:w-5 md:h-5 text-blue-500 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              className="opacity-25"
            />
            <path
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              className="opacity-75"
            />
          </svg>
        ) : (
          <svg
            className={`w-4 h-4 md:w-5 md:h-5 ${!hasLocationData ? "text-gray-400" : "text-gray-700"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        )}
      </button>

      {/* Compass Toggle Button */}
      <button
        onClick={handleCompassPress}
        className={`
          w-11 h-11 md:w-12 md:h-12 rounded-xl shadow-md border transition-all duration-200
          flex items-center justify-center active:scale-95 touch-manipulation
          backdrop-blur-sm
          ${
            isCompassEnabled
              ? "bg-blue-500/95 text-white border-blue-400 shadow-blue-200 hover:bg-blue-600"
              : "bg-white/95 text-gray-700 border-gray-200/80 hover:bg-gray-50 hover:shadow-lg md:hover:scale-105"
          }
          ${isPressed === "compass" ? "scale-95" : ""}
        `}
        title={
          isCompassEnabled
            ? "Disable compass mode (C)"
            : "Enable compass mode (C)"
        }
        aria-label={`${isCompassEnabled ? "Disable" : "Enable"} compass orientation. Keyboard shortcut: C`}
      >
        <svg
          className="w-4 h-4 md:w-5 md:h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            transform: isCompassEnabled
              ? `rotate(${-currentBearing}deg)`
              : "none",
            transition: "transform 0.3s ease-out",
          }}
        >
          {/* Compass circle */}
          <circle cx="12" cy="12" r="9" strokeWidth={1.5} />

          {/* North indicator (triangle pointing up) */}
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M12 4l2 4h-4l2-4z"
            fill={isCompassEnabled ? "currentColor" : "none"}
          />

          {/* Cardinal direction markers */}
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1}
            d="M12 3v2M12 19v2M21 12h-2M5 12H3"
          />

          {/* Center dot */}
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      </button>

      {/* Fit to Bounds Button */}
      <button
        onClick={handleFitToBoundsPress}
        disabled={!hasLocationData}
        className={`
          w-11 h-11 md:w-12 md:h-12 bg-white rounded-xl shadow-md border border-gray-200/80
          flex items-center justify-center transition-all duration-200
          backdrop-blur-sm bg-white/95 touch-manipulation
          ${
            !hasLocationData
              ? "opacity-50 cursor-not-allowed"
              : "hover:bg-gray-50 hover:shadow-lg active:scale-95 md:hover:scale-105"
          }
          ${isPressed === "fitBounds" || isFittingBounds ? "scale-95 bg-gray-100" : ""}
          ${isFittingBounds ? "animate-pulse shadow-blue-200" : ""}
        `}
        title="Fit all locations to view (F)"
        aria-label="Fit all location data to map bounds. Keyboard shortcut: F"
      >
        {isFittingBounds ? (
          <svg
            className="w-4 h-4 md:w-5 md:h-5 text-blue-500 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              className="opacity-25"
            />
            <path
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              className="opacity-75"
            />
          </svg>
        ) : (
          <svg
            className={`w-4 h-4 md:w-5 md:h-5 ${!hasLocationData ? "text-gray-400" : "text-gray-700"}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
        )}
      </button>
    </div>
  );
};
