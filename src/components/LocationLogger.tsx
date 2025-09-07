import type React from "react";
import { useLocationLogger } from "../hooks/useLocationLogger";
import { LoadingOverlay } from "./LoadingOverlay";

interface LocationLoggerProps {
  className?: string;
}

export const LocationLogger: React.FC<LocationLoggerProps> = ({
  className = "",
}) => {
  const {
    status,
    positions,
    isLoading,
    error,
    startLogging,
    stopLogging,
    clearPositions,
    getCurrentPosition,
    clearError,
  } = useLocationLogger();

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
    <div className={`bg-white rounded-lg shadow-sm border p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Location Logger</h3>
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
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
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
                <title>Close error</title>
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
      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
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
            <div className="font-mono text-xs text-gray-700">{sessionId}</div>
          </div>
        )}
        {lastLogTime && (
          <div className="col-span-2">
            <span className="text-gray-500">Last Log:</span>
            <div className="font-medium">{lastLogTime.toLocaleString()}</div>
          </div>
        )}
      </div>

      {/* Configuration Display */}
      {status?.config && (
        <div className="mb-4 p-3 bg-gray-50 rounded-md">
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
            disabled={isLoading}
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
            disabled={isLoading}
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
          disabled={isLoading}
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
            disabled={isLoading}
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
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">
            Recent Positions ({positions.slice(-3).length} of {positions.length}
            )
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
                          • Alt: {position.position.coords.altitude.toFixed(1)}m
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

      {/* Loading Overlay */}
      <LoadingOverlay isVisible={isLoading} />
    </div>
  );
};
