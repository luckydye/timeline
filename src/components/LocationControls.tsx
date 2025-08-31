import React, { useState, useEffect } from "react";

interface LocationControlsProps {
  onDateChange: (fromDate?: Date, toDate?: Date) => void;
  isLoading: boolean;
  stats: string;
}

/**
 * Modern mobile-first date range controls for location data
 * Designed to work as a tab in the bottom drawer
 */
export const LocationControls: React.FC<LocationControlsProps> = ({
  onDateChange,
  isLoading,
  stats,
}) => {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Set default dates on mount (yesterday to today)
  useEffect(() => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const todayStr = today.toISOString().split("T")[0];
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    setFromDate(yesterdayStr);
    setToDate(todayStr);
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
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);

    const fromStr = from.toISOString().split("T")[0];
    const toStr = to.toISOString().split("T")[0];

    setFromDate(fromStr);
    setToDate(toStr);
    onDateChange(from, to);
  };

  return (
    <div className="p-4 space-y-6 bg-white min-h-0">
      {/* Status Section */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 border border-blue-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div
              className={`w-2 h-2 rounded-full ${isLoading ? "bg-yellow-400 animate-pulse" : "bg-green-400"}`}
            ></div>
            <h3 className="text-sm font-semibold text-gray-800">Status</h3>
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-2">
          {isLoading ? (
            <span className="flex items-center">
              <svg
                className="animate-spin -ml-1 mr-2 h-4 w-4 text-blue-500"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              Loading location data...
            </span>
          ) : (
            stats
          )}
        </p>
      </div>

      {/* Quick Presets */}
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
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          Custom Range
        </h3>

        {/* Date Inputs */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="dateFrom"
              className="block text-sm font-medium text-gray-700"
            >
              From Date
            </label>
            <input
              type="date"
              id="dateFrom"
              name="dateFrom"
              value={fromDate}
              onChange={(e) => handleDateChange("from", e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:bg-gray-50 transition-colors bg-white"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="dateTo"
              className="block text-sm font-medium text-gray-700"
            >
              To Date
            </label>
            <input
              type="date"
              id="dateTo"
              name="dateTo"
              value={toDate}
              onChange={(e) => handleDateChange("to", e.target.value)}
              disabled={isLoading}
              min={fromDate}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl text-base focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:bg-gray-50 transition-colors bg-white"
            />
          </div>
        </div>

        {/* Date Range Summary */}
        {fromDate && toDate && (
          <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <svg
                  className="w-4 h-4 text-blue-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="text-sm font-medium text-blue-800">
                  Selected Range
                </span>
              </div>
            </div>
            <p className="text-sm text-blue-600 mt-1">
              {Math.ceil(
                (new Date(toDate).getTime() - new Date(fromDate).getTime()) /
                  (1000 * 60 * 60 * 24),
              ) + 1}{" "}
              day(s)
            </p>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
        <div className="flex items-start space-x-2">
          <svg
            className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0"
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
            <p className="text-xs font-medium text-amber-800">Tips</p>
            <p className="text-xs text-amber-700 mt-1">
              • Choose smaller date ranges for better performance
              <br />
              • Data is filtered to show meaningful location changes
              <br />• Use quick presets for common time periods
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
