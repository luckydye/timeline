import type React from "react";
import { useMemo, useState } from "react";
import type { LocationPoint } from "../types";

interface DistanceChartProps {
  locationData: LocationPoint[];
  fromDate: string;
  toDate: string;
  className?: string;
  isLoading?: boolean;
}

interface ActivityData {
  date: string;
  count: number;
  distance?: number;
  hour?: number;
  label: string;
}

/**
 * Distance chart component that shows distance traveled over time
 *
 * Features:
 * - Automatically switches between hourly (≤2 days) and daily (>2 days) views
 * - Shows distance (km traveled) in each time period
 * - Interactive bars with hover tooltips showing exact values
 * - Color-coded bars based on intensity (gray → indigo → blue → amber → orange → red)
 * - Summary statistics: total distance, active periods, peak distance, and average
 * - Responsive design with horizontal scrolling for large datasets
 * - Loading and empty states
 *
 * Distance calculations use the Haversine formula for accurate geographic distances.
 */
export const DistanceChart: React.FC<DistanceChartProps> = ({
  locationData,
  fromDate,
  toDate,
  className = "",
  isLoading = false,
}) => {
  // Calculate activity data based on the timespan
  const activityData = useMemo(() => {
    if (!locationData || locationData.length === 0) return [];

    const from = new Date(fromDate);
    const to = new Date(toDate);
    const timeDiff = to.getTime() - from.getTime();
    const daysDiff = timeDiff / (1000 * 3600 * 24);

    // If timespan is 2 days or less, show hourly data
    if (daysDiff <= 2) {
      return generateHourlyData(locationData, from, to);
    } else {
      return generateDailyData(locationData, from, to);
    }
  }, [locationData, fromDate, toDate]);

  const maxValue = useMemo(() => {
    const values = activityData.map((d) => d.distance || 0);
    return Math.max(...values, 1);
  }, [activityData]);

  if (isLoading) {
    return (
      <div
        className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center">
            <svg
              className="w-5 h-5 mr-2 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            Distance Chart
          </h3>
        </div>
        <div className="h-40 bg-gray-50 rounded-lg flex items-center justify-center animate-pulse">
          <div className="text-gray-400">Loading activity data...</div>
        </div>
      </div>
    );
  }

  if (activityData.length === 0) {
    return (
      <div
        className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800 flex items-center">
            <svg
              className="w-5 h-5 mr-2 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            Distance Chart
          </h3>
        </div>
        <div className="h-40 bg-gray-50 rounded-lg flex items-center justify-center">
          <div className="text-center text-gray-500">
            <svg
              className="w-12 h-12 mx-auto mb-3 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <p className="text-sm">No activity data for selected period</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-lg border border-gray-200 p-4 ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center">
          <svg
            className="w-5 h-5 mr-2 text-gray-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          Distance Chart
        </h3>
        <div className="text-sm text-gray-500">
          {`${calculateTotalDistance(locationData).toFixed(2)} km total`}
        </div>
      </div>

      <div className="relative">
        {/* Chart container */}
        <div className="h-40 w-full relative overflow-x-auto">
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${Math.max(activityData.length * 40, 400)} 160`}
            className="min-w-full"
          >
            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
              <g key={ratio}>
                <line
                  x1="0"
                  y1={160 - ratio * 140}
                  x2="100%"
                  y2={160 - ratio * 140}
                  stroke="#e5e7eb"
                  strokeWidth="1"
                  strokeDasharray={ratio === 0 ? "none" : "2,2"}
                />
                <text
                  x="4"
                  y={160 - ratio * 140 - 4}
                  fill="#6b7280"
                  fontSize="10"
                  fontFamily="system-ui"
                >
                  {(maxValue * ratio).toFixed(1)}
                </text>
              </g>
            ))}

            {/* Bars */}
            {activityData.map((data, index) => {
              const value = data.distance || 0;
              const barHeight = (value / maxValue) * 140;
              const x = index * 40 + 20;
              const y = 160 - barHeight;

              return (
                <g key={`${data.date}-${data.hour || 0}`}>
                  <rect
                    x={x - 15}
                    y={y}
                    width="30"
                    height={barHeight || 2}
                    fill={getBarColor(value, maxValue)}
                    rx="2"
                    className="hover:opacity-80 transition-all duration-200 cursor-pointer"
                  >
                    <title>
                      {`${data.label}: ${(data.distance || 0).toFixed(2)} km`}
                    </title>
                  </rect>

                  {/* Data label on hover */}
                  {value > 0 && (
                    <text
                      x={x}
                      y={y - 4}
                      fill="#374151"
                      fontSize="10"
                      fontFamily="system-ui"
                      textAnchor="middle"
                      className="opacity-0 hover:opacity-100 transition-opacity pointer-events-none"
                    >
                      {(value as number).toFixed(1)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* X-axis labels */}
        <div className="flex justify-between text-xs text-gray-500 mt-2 overflow-x-auto">
          <div
            className="flex"
            style={{ minWidth: `${Math.max(activityData.length * 40, 400)}px` }}
          >
            {activityData.map((data, index) => (
              <div
                key={`${data.date}-${data.hour || 0}`}
                className="flex-shrink-0 text-center"
                style={{ width: "40px" }}
              >
                {index % Math.max(Math.ceil(activityData.length / 10), 1) ===
                  0 && (
                  <span className="block transform -rotate-45 origin-center mt-2 text-xs">
                    {formatLabel(data)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div className="mt-4 grid grid-cols-4 gap-3 text-center border-t border-gray-100 pt-4">
        <div>
          <div className="text-lg font-semibold text-blue-600">
            {`${activityData.reduce((sum, d) => sum + (d.distance || 0), 0).toFixed(1)} km`}
          </div>
          <div className="text-xs text-gray-500">Total Distance</div>
        </div>
        <div>
          <div className="text-lg font-semibold text-green-600">
            {activityData.filter((d) => (d.distance || 0) > 0).length}
          </div>
          <div className="text-xs text-gray-500">Active Periods</div>
        </div>
        <div>
          <div className="text-lg font-semibold text-purple-600">
            {`${Math.max(...activityData.map((d) => d.distance || 0)).toFixed(1)} km`}
          </div>
          <div className="text-xs text-gray-500">Peak Distance</div>
        </div>
        <div>
          <div className="text-lg font-semibold text-orange-600">
            {`${(activityData.reduce((sum, d) => sum + (d.distance || 0), 0) / activityData.length).toFixed(1)} km`}
          </div>
          <div className="text-xs text-gray-500">Avg Per Period</div>
        </div>
      </div>
    </div>
  );
};

// Helper function to generate hourly activity data
function generateHourlyData(
  locationData: LocationPoint[],
  from: Date,
  to: Date,
): ActivityData[] {
  const data: ActivityData[] = [];
  const hourCounts = new Map<string, number>();
  const hourDistances = new Map<string, number>();

  // Sort location data by timestamp for distance calculations
  const sortedData = [...locationData].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  // Count points and calculate distances by hour
  sortedData.forEach((point, index) => {
    const pointDate = new Date(point.timestamp);
    if (pointDate >= from && pointDate <= to) {
      const hourKey = `${pointDate.getFullYear()}-${(pointDate.getMonth() + 1).toString().padStart(2, "0")}-${pointDate.getDate().toString().padStart(2, "0")}-${pointDate.getHours().toString().padStart(2, "0")}`;

      // Count points
      hourCounts.set(hourKey, (hourCounts.get(hourKey) || 0) + 1);

      // Calculate distance from previous point
      if (index > 0) {
        const prevPoint = sortedData[index - 1];
        const prevDate = new Date(prevPoint.timestamp);
        const distance = calculateDistance(
          prevPoint.lat,
          prevPoint.lng,
          point.lat,
          point.lng,
        );

        if (prevDate >= from && prevDate <= to) {
          hourDistances.set(
            hourKey,
            (hourDistances.get(hourKey) || 0) + distance,
          );
        }
      }
    }
  });

  // Generate hourly slots
  const current = new Date(from);
  current.setMinutes(0, 0, 0);

  while (current <= to) {
    const hourKey = `${current.getFullYear()}-${(current.getMonth() + 1).toString().padStart(2, "0")}-${current.getDate().toString().padStart(2, "0")}-${current.getHours().toString().padStart(2, "0")}`;
    const count = hourCounts.get(hourKey) || 0;

    const distance = hourDistances.get(hourKey) || 0;

    data.push({
      date: current.toISOString().split("T")[0],
      hour: current.getHours(),
      count,
      distance,
      label: `${current.toLocaleDateString()} ${current.getHours().toString().padStart(2, "0")}:00`,
    });

    current.setHours(current.getHours() + 1);
  }

  return data;
}

// Helper function to generate daily activity data
function generateDailyData(
  locationData: LocationPoint[],
  from: Date,
  to: Date,
): ActivityData[] {
  const data: ActivityData[] = [];
  const dayCounts = new Map<string, number>();
  const dayDistances = new Map<string, number>();

  // Sort location data by timestamp for distance calculations
  const sortedData = [...locationData].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  // Count points and calculate distances by day
  sortedData.forEach((point, index) => {
    const pointDate = new Date(point.timestamp);
    if (pointDate >= from && pointDate <= to) {
      const dayKey = pointDate.toISOString().split("T")[0];

      // Count points
      dayCounts.set(dayKey, (dayCounts.get(dayKey) || 0) + 1);

      // Calculate distance from previous point
      if (index > 0) {
        const prevPoint = sortedData[index - 1];
        const prevDate = new Date(prevPoint.timestamp);
        const distance = calculateDistance(
          prevPoint.lat,
          prevPoint.lng,
          point.lat,
          point.lng,
        );

        if (prevDate >= from && prevDate <= to) {
          dayDistances.set(dayKey, (dayDistances.get(dayKey) || 0) + distance);
        }
      }
    }
  });

  // Generate daily slots
  const current = new Date(from);
  current.setHours(0, 0, 0, 0);

  while (current <= to) {
    const dayKey = current.toISOString().split("T")[0];
    const count = dayCounts.get(dayKey) || 0;

    const distance = dayDistances.get(dayKey) || 0;

    data.push({
      date: dayKey,
      count,
      distance,
      label: current.toLocaleDateString(),
    });

    current.setDate(current.getDate() + 1);
  }

  return data;
}

// Helper function to calculate distance between two points (Haversine formula)
function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Helper function to calculate total distance
function calculateTotalDistance(locationData: LocationPoint[]): number {
  if (locationData.length < 2) return 0;

  const sortedData = [...locationData].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
  );

  let totalDistance = 0;
  for (let i = 1; i < sortedData.length; i++) {
    const prev = sortedData[i - 1];
    const curr = sortedData[i];
    totalDistance += calculateDistance(prev.lat, prev.lng, curr.lat, curr.lng);
  }

  return totalDistance;
}

// Helper function to get bar color based on activity level
function getBarColor(value: number, maxValue: number): string {
  if (value === 0) return "#e5e7eb";

  const intensity = value / maxValue;
  if (intensity >= 0.8) return "#dc2626"; // red-600
  if (intensity >= 0.6) return "#ea580c"; // orange-600
  if (intensity >= 0.4) return "#d97706"; // amber-600
  if (intensity >= 0.2) return "#3b82f6"; // blue-600
  return "#6366f1"; // indigo-600
}

// Helper function to format labels
function formatLabel(data: ActivityData): string {
  if (data.hour !== undefined) {
    // Hourly format
    const date = new Date(data.date);
    return `${date.getMonth() + 1}/${date.getDate()} ${data.hour.toString().padStart(2, "0")}h`;
  } else {
    // Daily format
    const date = new Date(data.date);
    return `${date.getMonth() + 1}/${date.getDate()}`;
  }
}
