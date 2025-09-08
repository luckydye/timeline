import type React from "react";
import { useState, useEffect, useId } from "react";
import { LocationStats } from "./LocationStats";
import { LoadingOverlay } from "./LoadingOverlay";
import { DistanceChart } from "./DistanceChart";
import { useLocationLogger } from "../hooks/useLocationLogger";
import type { LocationPoint } from "../types";

interface HistoryTabProps {
  onDateChange: (fromDate?: Date, toDate?: Date) => void;
  isLoading: boolean;
  stats: string;
  locationData: LocationPoint[];
}

/**
 * Combined History tab with date controls and location logger
 * Merges functionality from LocationControls and LocationLogger
 */
export const HistoryTab: React.FC<HistoryTabProps> = ({
  onDateChange,
  isLoading,
  stats,
  locationData,
}) => {
  // Date controls state
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Generate unique IDs
  const fromDateId = useId();
  const toDateId = useId();

  // Location logger hook
  const {
    status,
    positions,
    isLoading: loggerLoading,
    error,
    startLogging,
    stopLogging,
    clearPositions,
    getCurrentPosition,
    clearError,
  } = useLocationLogger();

  // Set default dates on mount (yesterday to today)
  useEffect(() => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const todayStr = today.toISOString().split("T")[0];
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    setFromDate(yesterdayStr || "");
    setToDate(todayStr || "");
  }, []);

  // Handle date changes
  const handleDateChange = (field: "from" | "to", value: string) => {
    let newFromDate = fromDate;
    let newToDate = toDate;

    if (field === "from") {
      setFromDate(value);
      newFromDate = value;
    } else {
      setToDate(value);
      newToDate = value;
    }

    // Trigger callback if both dates are set
    if (newFromDate && newToDate) {
      const from = new Date(newFromDate);
      const to = new Date(newToDate);

      // Validate date range
      if (from <= to) {
        onDateChange(from, to);
      }
    }
  };

  // Quick date range presets
  const setPresetRange = (days: number) => {
    const today = new Date();
    let from = new Date();
    let to = new Date();

    if (days === 0) {
      // "Today" - from today to today
      from = new Date(today);
      to = new Date(today);
    } else if (days === 1) {
      // "Yesterday" - from yesterday to yesterday
      from = new Date(today);
      from.setDate(today.getDate() - 1);
      to = new Date(from);
    } else {
      // Other ranges - from N days ago to today
      from = new Date(today);
      from.setDate(today.getDate() - (days - 1));
      to = new Date(today);
    }

    // Set time ranges to cover full days
    from.setHours(0, 0, 0, 0);
    to.setHours(23, 59, 59, 999);

    const fromStr = from.toISOString().split("T")[0];
    const toStr = to.toISOString().split("T")[0];

    setFromDate(fromStr || "");
    setToDate(toStr || "");
    onDateChange(from, to);
  };

  // Location logger handlers
  const handleStartLogging = async () => {
    try {
      await startLogging();
    } catch (error) {
      console.error("Failed to start location logging:", error);
    }
  };

  const handleStopLogging = async () => {
    try {
      await stopLogging();
    } catch (error) {
      console.error("Failed to stop location logging:", error);
    }
  };

  const handleClearPositions = async () => {
    try {
      await clearPositions();
    } catch (error) {
      console.error("Failed to clear positions:", error);
    }
  };

  const handleGetCurrentPosition = async () => {
    try {
      const position = await getCurrentPosition();
      console.log("Current position:", position);
      alert(
        `Current position: ${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`,
      );
    } catch (error) {
      console.error("Failed to get current position:", error);
    }
  };

  const isRunning = status?.is_running || false;
  const positionCount = positions.length;
  const sessionId = status?.session_id;
  const lastLogTime = status?.last_log_time
    ? new Date(status.last_log_time)
    : null;
  const totalLogged = status?.total_positions_logged || 0;

  return (
    <div className="bg-white min-h-0 space-y-6">
      {/* Location Stats at the top */}
      <LocationStats
        locationData={locationData}
        isLoading={isLoading}
        stats={stats}
        fromDate={fromDate}
        toDate={toDate}
      />

      {/* Distance Chart */}
      <DistanceChart
        locationData={locationData}
        fromDate={fromDate}
        toDate={toDate}
        isLoading={isLoading}
        className="mx-4"
      />

      <div className="px-4 space-y-6">
        {/* Date Range Controls Section */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center">
            <svg
              className="w-5 h-5 mr-2 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <title>Date Range</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            Date Range
          </h2>

          {/* Quick Presets */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-gray-700 flex items-center">
              <svg
                className="w-4 h-4 mr-2 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Quick Range</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Quick Range
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Today", days: 0 },
                { label: "Yesterday", days: 1 },
                { label: "Last 3 days", days: 3 },
                { label: "Last week", days: 7 },
                { label: "Last 2 weeks", days: 14 },
                { label: "Last month", days: 30 },
              ].map(({ label, days }) => (
                <button
                  type="button"
                  key={days}
                  onClick={() => setPresetRange(days)}
                  disabled={isLoading}
                  className="px-4 py-3 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 rounded-xl text-sm font-medium text-gray-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-200 hover:border-gray-300"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Date Range */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-gray-700 flex items-center">
              <svg
                className="w-4 h-4 mr-2 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Custom Range</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              Custom Range
            </h3>

            {/* Date Inputs */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor={fromDateId}
                  className="block text-sm font-medium text-gray-700"
                >
                  From Date
                </label>
                <input
                  type="date"
                  id={fromDateId}
                  name="dateFrom"
                  value={fromDate}
                  onChange={(e) => handleDateChange("from", e.target.value)}
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:bg-gray-50 transition-colors bg-white"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={toDateId}
                  className="block text-sm font-medium text-gray-700"
                >
                  To Date
                </label>
                <input
                  type="date"
                  id={toDateId}
                  name="dateTo"
                  value={toDate}
                  onChange={(e) => handleDateChange("to", e.target.value)}
                  disabled={isLoading}
                  min={fromDate}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:bg-gray-50 transition-colors bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200"></div>

        {/* Location Logger Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center">
              <svg
                className="w-5 h-5 mr-2 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Location Logger</title>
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
              Location Logger
            </h2>
            <div
              className={`px-2 py-1 rounded-full text-xs font-medium ${
                isRunning
                  ? "bg-green-100 text-green-800"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {isRunning ? "Running" : "Stopped"}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="flex items-center justify-between">
                <p className="text-sm text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={clearError}
                  className="text-red-400 hover:text-red-600"
                  aria-label="Clear error"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <title>Clear error</title>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Status Info */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Local Positions:</span>
              <div className="font-medium">{positionCount}</div>
            </div>
            <div>
              <span className="text-gray-500">Total Logged:</span>
              <div className="font-medium">{totalLogged}</div>
            </div>
            {sessionId && (
              <div className="col-span-2">
                <span className="text-gray-500">Session ID:</span>
                <div className="font-mono text-xs text-gray-700">
                  {sessionId}
                </div>
              </div>
            )}
            {lastLogTime && (
              <div className="col-span-2">
                <span className="text-gray-500">Last Log:</span>
                <div className="font-medium">
                  {lastLogTime.toLocaleString()}
                </div>
              </div>
            )}
          </div>

          {/* Configuration Display */}
          {status?.config && (
            <div className="p-3 bg-gray-50 rounded-md">
              <h4 className="text-sm font-medium text-gray-700 mb-2">
                Configuration
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                <div>
                  <span className="font-medium">Interval:</span>{" "}
                  {status.config.interval_seconds}s
                </div>
                <div>
                  <span className="font-medium">Accuracy:</span>{" "}
                  {status.config.high_accuracy ? "High" : "Normal"}
                </div>
                <div>
                  <span className="font-medium">Min Accuracy:</span>{" "}
                  {status.config.min_accuracy_meters}m
                </div>
                <div>
                  <span className="font-medium">Timeout:</span>{" "}
                  {status.config.timeout_ms}ms
                </div>
                {status.config.http_config && (
                  <>
                    <div className="col-span-2">
                      <span className="font-medium">Server:</span>{" "}
                      {status.config.http_config.server_url}
                    </div>
                    <div>
                      <span className="font-medium">Batch Size:</span>{" "}
                      {status.config.http_config.batch_size}
                    </div>
                    <div>
                      <span className="font-medium">Batch Interval:</span>{" "}
                      {status.config.http_config.batch_interval_seconds}s
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Control Buttons */}
          <div className="flex flex-wrap gap-2">
            {!isRunning ? (
              <button
                type="button"
                onClick={handleStartLogging}
                disabled={loggerLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                aria-label="Start location logging"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Start logging</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M19 10a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Start Logging
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStopLogging}
                disabled={loggerLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                aria-label="Stop location logging"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Stop logging</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 9l6 6m0-6L9 15"
                  />
                </svg>
                Stop Logging
              </button>
            )}

            <button
              type="button"
              onClick={handleGetCurrentPosition}
              disabled={loggerLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              aria-label="Get current position"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Get position</title>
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
              Get Position
            </button>

            {positionCount > 0 && (
              <button
                type="button"
                onClick={handleClearPositions}
                disabled={loggerLoading}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                aria-label="Clear all logged positions"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>Clear positions</title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Clear Positions
              </button>
            )}
          </div>

          {/* Recent Positions Preview */}
          {positions.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-gray-700">
                Recent Positions ({positions.slice(-3).length} of{" "}
                {positions.length})
              </h4>
              <div className="space-y-2">
                {positions.slice(-3).map((position, index) => (
                  <div
                    key={`${position.session_id}-${index}`}
                    className="text-xs bg-gray-50 p-2 rounded border"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-mono">
                          {position.position.coords.latitude.toFixed(6)},{" "}
                          {position.position.coords.longitude.toFixed(6)}
                        </div>
                        <div className="text-gray-500">
                          Accuracy: {position.accuracy.toFixed(1)}m
                          {position.position.coords.altitude && (
                            <span>
                              {" "}
                              • Alt:{" "}
                              {position.position.coords.altitude.toFixed(1)}m
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-gray-500">
                        {new Date(position.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Loading Overlay */}
      <LoadingOverlay isVisible={loggerLoading} />
    </div>
  );
};
