import type React from "react";
import { useState, useEffect } from "react";

interface LocationControlsProps {
  onDateChange: (fromDate?: Date, toDate?: Date) => void;
  isLoading: boolean;
  stats: string;
}

/**
 * Component for controlling date range selection for location data
 */
export const LocationControls: React.FC<LocationControlsProps> = ({
  onDateChange,
  isLoading,
  stats,
}) => {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Set default dates on mount
  useEffect(() => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const todayStr = today.toISOString().split("T")[0];
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    setFromDate(yesterdayStr || "");
    setToDate(todayStr || "");
  }, []);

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

    // Only trigger callback if both dates are set
    if (newFromDate && newToDate) {
      const from = new Date(newFromDate);
      const to = new Date(newToDate);
      onDateChange(from, to);
    }
  };

  return (
    <div className="drawer group/blur -translate-x-1/2 pointer-events-none fixed top-[90vh] left-1/2 z-50 block h-[40px] w-full transition-all">
      <drawer-track className="block h-full w-full translate-y-0 touch-none overflow-visible">
        <div className="pointer-events-auto relative rounded-t-lg bg-zinc-50">
          <div className="h-[calc(100vh-env(safe-area-inset-top))] w-full touch-auto">
            {/* Stats display */}
            <div className="bg-gray-200 py-2 px-4 text-center text-sm text-gray-500">
              {isLoading ? "Loading location data..." : stats}
            </div>

            {/* Date controls form */}
            <div className="w-full bg-white p-4 shadow-sm flex gap-4 items-center flex-wrap md:flex-col md:items-stretch">
              <div className="flex items-center gap-2 md:justify-between">
                <label htmlFor="dateFrom" className="font-medium text-gray-600">
                  From:
                </label>
                <input
                  name="dateFrom"
                  type="date"
                  id="dateFrom"
                  value={fromDate}
                  onChange={(e) => handleDateChange("from", e.target.value)}
                  disabled={isLoading}
                  className="p-2 border border-gray-400 rounded text-sm disabled:opacity-50 disabled:bg-gray-100"
                />
              </div>

              <div className="flex items-center gap-2 md:justify-between">
                <label htmlFor="dateTo" className="font-medium text-gray-600">
                  To:
                </label>
                <input
                  name="dateTo"
                  type="date"
                  id="dateTo"
                  value={toDate}
                  onChange={(e) => handleDateChange("to", e.target.value)}
                  disabled={isLoading}
                  className="p-2 border border-gray-400 rounded text-sm disabled:opacity-50 disabled:bg-gray-100"
                />
              </div>
            </div>
          </div>
        </div>
      </drawer-track>
    </div>
  );
};
