import React, { useState, useEffect } from "react";

interface MapSettingsProps {
  onSettingChange: (setting: string, value: any) => void;
}

/**
 * Map settings and preferences component for the bottom drawer
 * Allows users to customize map appearance and behavior
 */
export const MapSettings: React.FC<MapSettingsProps> = ({ onSettingChange }) => {
  const [settings, setSettings] = useState({
    mapStyle: "streets",
    showTraffic: false,
    show3D: false,
    showSatellite: false,
    pathColor: "#e74c3c",
    pathWidth: 4,
    showMarkers: true,
    showStartEnd: true,
    animateToFit: true,
    clusterPoints: false,
  });

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem("mapSettings");
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings((prev) => ({ ...prev, ...parsed }));
      } catch (error) {
        console.error("Failed to load map settings:", error);
      }
    }
  }, []);

  // Save settings to localStorage and notify parent
  const updateSetting = (key: string, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    localStorage.setItem("mapSettings", JSON.stringify(newSettings));
    onSettingChange(key, value);
  };

  const mapStyles = [
    { id: "streets", name: "Streets", preview: "🗺️" },
    { id: "outdoors", name: "Outdoors", preview: "🏞️" },
    { id: "light", name: "Light", preview: "☀️" },
    { id: "dark", name: "Dark", preview: "🌙" },
    { id: "satellite", name: "Satellite", preview: "🛰️" },
    { id: "satellite-streets", name: "Hybrid", preview: "🌍" },
  ];

  const pathColors = [
    { color: "#e74c3c", name: "Red" },
    { color: "#3498db", name: "Blue" },
    { color: "#2ecc71", name: "Green" },
    { color: "#f39c12", name: "Orange" },
    { color: "#9b59b6", name: "Purple" },
    { color: "#1abc9c", name: "Turquoise" },
    { color: "#34495e", name: "Dark Gray" },
    { color: "#e91e63", name: "Pink" },
  ];

  return (
    <div className="p-4 space-y-6 bg-white min-h-0">
      {/* Map Style */}
      <div className="space-y-3">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          <svg
            className="w-4 h-4 mr-2 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-1.447-.894L15 4m0 13V4m-6 3v10"
            />
          </svg>
          Map Style
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {mapStyles.map((style) => (
            <button
              key={style.id}
              onClick={() => updateSetting("mapStyle", style.id)}
              className={`p-3 rounded-xl border-2 transition-all duration-200 ${
                settings.mapStyle === style.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300 bg-white"
              }`}
            >
              <div className="text-xl mb-1">{style.preview}</div>
              <div className="text-xs font-medium text-gray-700">
                {style.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Path Appearance */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          <svg
            className="w-4 h-4 mr-2 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zM7 21h16a2 2 0 002-2v-4a2 2 0 00-2-2h-4l-3 3-3-3H7z"
            />
          </svg>
          Path Style
        </h3>

        {/* Path Color */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Path Color
          </label>
          <div className="grid grid-cols-4 gap-2">
            {pathColors.map((colorOption) => (
              <button
                key={colorOption.color}
                onClick={() => updateSetting("pathColor", colorOption.color)}
                className={`relative w-full h-12 rounded-lg border-2 transition-all duration-200 ${
                  settings.pathColor === colorOption.color
                    ? "border-gray-400 ring-2 ring-blue-500"
                    : "border-gray-200 hover:border-gray-300"
                }`}
                style={{ backgroundColor: colorOption.color }}
                title={colorOption.name}
              >
                {settings.pathColor === colorOption.color && (
                  <svg
                    className="w-4 h-4 text-white absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Path Width */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            Path Width: {settings.pathWidth}px
          </label>
          <input
            type="range"
            min="1"
            max="10"
            step="1"
            value={settings.pathWidth}
            onChange={(e) => updateSetting("pathWidth", parseInt(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>Thin</span>
            <span>Thick</span>
          </div>
        </div>
      </div>

      {/* Display Options */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-gray-800 flex items-center">
          <svg
            className="w-4 h-4 mr-2 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
            />
          </svg>
          Display Options
        </h3>

        <div className="space-y-3">
          {/* Toggle Switches */}
          {[
            {
              key: "showMarkers",
              label: "Show Location Markers",
              description: "Display markers at location points",
            },
            {
              key: "showStartEnd",
              label: "Show Start/End Points",
              description: "Highlight first and last locations",
            },
            {
              key: "animateToFit",
              label: "Auto-fit to Data",
              description: "Automatically zoom to show all data",
            },
            {
              key: "clusterPoints",
              label: "Cluster Points",
              description: "Group nearby points together",
            },
            {
              key: "showTraffic",
              label: "Show Traffic",
              description: "Display traffic information (if available)",
            },
            {
              key: "show3D",
              label: "3D Buildings",
              description: "Show buildings in 3D",
            },
          ].map((option) => (
            <div key={option.key} className="flex items-center justify-between">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-700">
                  {option.label}
                </label>
                <p className="text-xs text-gray-500">{option.description}</p>
              </div>
              <button
                onClick={() =>
                  updateSetting(option.key, !settings[option.key as keyof typeof settings])
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings[option.key as keyof typeof settings]
                    ? "bg-blue-600"
                    : "bg-gray-200"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings[option.key as keyof typeof settings]
                      ? "translate-x-6"
                      : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Reset Settings */}
      <div className="border-t border-gray-200 pt-6">
        <button
          onClick={() => {
            const defaultSettings = {
              mapStyle: "streets",
              showTraffic: false,
              show3D: false,
              showSatellite: false,
              pathColor: "#e74c3c",
              pathWidth: 4,
              showMarkers: true,
              showStartEnd: true,
              animateToFit: true,
              clusterPoints: false,
            };
            setSettings(defaultSettings);
            localStorage.setItem("mapSettings", JSON.stringify(defaultSettings));
            Object.entries(defaultSettings).forEach(([key, value]) => {
              onSettingChange(key, value);
            });
          }}
          className="w-full px-4 py-3 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 rounded-xl text-sm font-medium text-gray-700 transition-all duration-200 flex items-center justify-center space-x-2"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          <span>Reset to Defaults</span>
        </button>
      </div>

      {/* Version Info */}
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-center space-x-2">
          <svg
            className="w-4 h-4 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="text-xs font-medium text-gray-600">
              Location History Viewer
            </p>
            <p className="text-xs text-gray-500">v1.0.0 • Powered by Mapbox</p>
          </div>
        </div>
      </div>
    </div>
  );
};
