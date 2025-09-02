import React, { useState, useEffect } from "react";
import { LocationStats } from "./LocationStats";
import type { LocationPoint } from "../types";

interface LocationControlsProps {
  onDateChange: (fromDate?: Date, toDate?: Date) => void;
  isLoading: boolean;
  stats: string;
  locationData: LocationPoint[];
}

/**
 * Modern mobile-first date range controls for location data
 * Designed to work as a tab in the bottom drawer
 */
export const LocationControls: React.FC<LocationControlsProps> = ({
  onDateChange,
  isLoading,
  stats,
  locationData,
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

    setFromDate(fromStr);
    setToDate(toStr);
    onDateChange(from, to);
  };

  return (
    <div className="bg-white min-h-0">
      {/* Location Stats at the top */}
      <LocationStats
        locationData={locationData}
        isLoading={isLoading}
        stats={stats}
        fromDate={fromDate}
        toDate={toDate}
      />

      <div className="px-4">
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
        <div className="space-y-4 mt-6">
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
        </div>
      </div>
    </div>
  );
};
