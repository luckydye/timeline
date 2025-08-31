import React, { useMemo } from "react";
import type { LocationPoint } from "../hooks/useLocationData";
import { calculateDistance } from "../utils/mapUtils";

interface LocationStatsProps {
  locationData: LocationPoint[];
  isLoading: boolean;
  stats: string;
}

/**
 * Statistics and analytics component for location data
 * Displays insights, metrics, and visualizations in the drawer
 */
export const LocationStats: React.FC<LocationStatsProps> = ({
  locationData,
  isLoading,
  stats,
}) => {
  // Calculate statistics from location data
  const statistics = useMemo(() => {
    if (locationData.length === 0) {
      return {
        totalPoints: 0,
        totalDistance: 0,
        averageSpeed: 0,
        timeSpan: 0,
        bounds: null,
        uniqueDays: 0,
        maxSpeed: 0,
        avgAccuracy: 0,
      };
    }

    let totalDistance = 0;
    let maxSpeed = 0;
    const uniqueDaysSet = new Set<string>();
    const speeds: number[] = [];

    // Calculate total distance and speeds
    for (let i = 1; i < locationData.length; i++) {
      const current = locationData[i];
      const previous = locationData[i - 1];

      if (current.lat && current.lng && previous.lat && previous.lng) {
        const distance = calculateDistance(
          previous.lat,
          previous.lng,
          current.lat,
          current.lng,
        );
        totalDistance += distance;

        // Calculate speed (m/s to km/h)
        const timeDiff =
          (new Date(current.timestamp).getTime() -
            new Date(previous.timestamp).getTime()) /
          1000; // seconds
        if (timeDiff > 0) {
          const speed = (distance / timeDiff) * 3.6; // km/h
          speeds.push(speed);
          maxSpeed = Math.max(maxSpeed, speed);
        }

        // Track unique days
        uniqueDaysSet.add(current.timestamp.split("T")[0]);
      }
    }

    // Calculate time span
    const startTime = new Date(locationData[0].timestamp);
    const endTime = new Date(locationData[locationData.length - 1].timestamp);
    const timeSpan = endTime.getTime() - startTime.getTime();

    // Calculate average speed
    const averageSpeed =
      speeds.length > 0
        ? speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length
        : 0;

    // Calculate bounds
    const lats = locationData.map((p) => p.lat).filter(Boolean);
    const lngs = locationData.map((p) => p.lng).filter(Boolean);
    const bounds =
      lats.length > 0 && lngs.length > 0
        ? {
            north: Math.max(...lats),
            south: Math.min(...lats),
            east: Math.max(...lngs),
            west: Math.min(...lngs),
          }
        : null;

    return {
      totalPoints: locationData.length,
      totalDistance,
      averageSpeed,
      timeSpan,
      bounds,
      uniqueDays: uniqueDaysSet.size,
      maxSpeed,
      avgAccuracy: 0, // TODO: Calculate if altitude data is available
    };
  }, [locationData]);

  // Format distance for display
  const formatDistance = (meters: number) => {
    if (meters < 1000) {
      return `${meters.toFixed(0)}m`;
    }
    return `${(meters / 1000).toFixed(2)}km`;
  };

  // Format time duration
  const formatDuration = (milliseconds: number) => {
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="p-4 space-y-4">
        <div className="animate-pulse space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 h-16 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  if (locationData.length === 0) {
    return (
      <div className="p-4 flex flex-col items-center justify-center space-y-4 text-center min-h-[200px]">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
          <svg
            className="w-8 h-8 text-gray-400"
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
        </div>
        <div>
          <h3 className="text-lg font-semibold text-gray-600">
            No Data Available
          </h3>
          <p className="text-sm text-gray-500 mt-1">
            Select a date range to view location statistics
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 bg-white min-h-0">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-blue-600 uppercase tracking-wide">
                Total Points
              </p>
              <p className="text-2xl font-bold text-blue-800">
                {statistics.totalPoints.toLocaleString()}
              </p>
            </div>
            <div className="w-8 h-8 bg-blue-200 rounded-lg flex items-center justify-center">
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
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-green-600 uppercase tracking-wide">
                Distance
              </p>
              <p className="text-2xl font-bold text-green-800">
                {formatDistance(statistics.totalDistance)}
              </p>
            </div>
            <div className="w-8 h-8 bg-green-200 rounded-lg flex items-center justify-center">
              <svg
                className="w-4 h-4 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-purple-600 uppercase tracking-wide">
                Avg Speed
              </p>
              <p className="text-2xl font-bold text-purple-800">
                {statistics.averageSpeed.toFixed(1)} km/h
              </p>
            </div>
            <div className="w-8 h-8 bg-purple-200 rounded-lg flex items-center justify-center">
              <svg
                className="w-4 h-4 text-purple-600"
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
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-orange-600 uppercase tracking-wide">
                Time Span
              </p>
              <p className="text-2xl font-bold text-orange-800">
                {formatDuration(statistics.timeSpan)}
              </p>
            </div>
            <div className="w-8 h-8 bg-orange-200 rounded-lg flex items-center justify-center">
              <svg
                className="w-4 h-4 text-orange-600"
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
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Metrics */}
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
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          Detailed Metrics
        </h3>

        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-600">
              Unique Days
            </span>
            <span className="text-sm font-bold text-gray-800">
              {statistics.uniqueDays}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-gray-600">Max Speed</span>
            <span className="text-sm font-bold text-gray-800">
              {statistics.maxSpeed.toFixed(1)} km/h
            </span>
          </div>
          {statistics.bounds && (
            <>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">
                  Latitude Range
                </span>
                <span className="text-sm font-bold text-gray-800">
                  {(statistics.bounds.north - statistics.bounds.south).toFixed(
                    4,
                  )}
                  °
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">
                  Longitude Range
                </span>
                <span className="text-sm font-bold text-gray-800">
                  {(statistics.bounds.east - statistics.bounds.west).toFixed(4)}
                  °
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Data Quality Info */}
      <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-200">
        <div className="flex items-start space-x-2">
          <svg
            className="w-4 h-4 text-indigo-600 mt-0.5 flex-shrink-0"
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
            <p className="text-xs font-medium text-indigo-800">Data Quality</p>
            <p className="text-xs text-indigo-700 mt-1">{stats}</p>
          </div>
        </div>
      </div>
    </div>
  );
};
