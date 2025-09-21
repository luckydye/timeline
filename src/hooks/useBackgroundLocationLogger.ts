import { invoke } from "@tauri-apps/api/core";
import { useCallback, useEffect, useState } from "react";
import {
	type BackgroundLocationOptions,
	type BackgroundLocationStatus,
	checkPermissions,
	isBackgroundLocationRunning,
	type PermissionStatus,
	requestPermissions,
	startBackgroundLocation,
	stopBackgroundLocation,
} from "../../geolocation/guest-js";
import type {
	TauriLocationLoggerConfig,
	TauriLocationLoggerStatus,
} from "../types";
import { useAuth } from "./useAuth";

interface UseBackgroundLocationLoggerReturn {
	// Permission state
	permissions: PermissionStatus | null;

	// Service state
	isAndroidServiceRunning: boolean;
	isRustLoggerRunning: boolean;
	isSystemRunning: boolean;

	// Loading states
	isLoading: boolean;
	isStarting: boolean;
	isStopping: boolean;

	// Error state
	error: string | null;

	// Actions
	startBackgroundLocationLogging: (
		options?: BackgroundLocationOptions,
	) => Promise<void>;
	stopBackgroundLocationLogging: () => Promise<void>;
	requestAllPermissions: () => Promise<boolean>;
	refreshStatus: () => Promise<void>;

	// Status info
	totalPositionsLogged: number;
	lastLogTime: string | null;
	sessionId: string | null;
}

interface UseBackgroundLocationLoggerOptions {
	autoStart?: boolean;
	defaultOptions?: BackgroundLocationOptions;
	onLocationUpdate?: (location: unknown) => void;
	onError?: (error: string) => void;
	onStatusChange?: (isRunning: boolean) => void;
}

/**
 * Unified background location logging system
 *
 * G'day mate! This hook coordinates:
 * - Android foreground service (for reliable location capture when locked)
 * - Rust location logger (for backend synchronization)
 * - Permission management
 * - Unified status monitoring
 *
 * The system works as follows:
 * 1. Android foreground service runs in background, capturing GPS locations
 * 2. Rust location logger batches and sends locations to your backend
 * 3. Everything is coordinated as one unified system
 */
export const useBackgroundLocationLogger = ({
	autoStart = false,
	defaultOptions = {
		enableHighAccuracy: false,
		intervalMs: 15000, // 15 seconds for good balance
	},
	onLocationUpdate,
	onError,
	onStatusChange,
}: UseBackgroundLocationLoggerOptions = {}): UseBackgroundLocationLoggerReturn => {
	// Authentication context
	const { isAuthenticated, token } = useAuth();

	// Direct Rust location logger state
	const [rustLoggerStatus, setRustLoggerStatus] =
		useState<TauriLocationLoggerStatus | null>(null);
	const [rustLoggerLoading, setRustLoggerLoading] = useState(false);
	const [rustLoggerError, setRustLoggerError] = useState<string | null>(null);

	// Local state
	const [permissions, setPermissions] = useState<PermissionStatus | null>(null);
	const [isAndroidServiceRunning, setIsAndroidServiceRunning] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [isStarting, setIsStarting] = useState(false);
	const [isStopping, setIsStopping] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Computed states
	const isRustLoggerRunning = rustLoggerStatus?.is_running || false;
	const isSystemRunning = isAndroidServiceRunning && isRustLoggerRunning;
	const totalPositionsLogged = rustLoggerStatus?.total_positions_logged || 0;
	const lastLogTime = rustLoggerStatus?.last_log_time || null;
	const sessionId = rustLoggerStatus?.session_id || null;

	// Check permissions
	const checkCurrentPermissions = useCallback(async () => {
		try {
			const perms = await checkPermissions();
			setPermissions(perms);
			return perms;
		} catch (err) {
			const errorMessage = "Failed to check permissions";
			setError(errorMessage);
			onError?.(errorMessage);
			throw err;
		}
	}, [onError]);

	// Check Android service status
	const checkAndroidServiceStatus = useCallback(async () => {
		try {
			const status: BackgroundLocationStatus =
				await isBackgroundLocationRunning();
			setIsAndroidServiceRunning(status.isRunning);
			return status.isRunning;
		} catch {
			const errorMessage = "Failed to check Android service status";
			setError(errorMessage);
			onError?.(errorMessage);
			return false;
		}
	}, [onError]);

	// Check Rust logger status
	const refreshRustStatus = useCallback(async () => {
		try {
			const status = await invoke<TauriLocationLoggerStatus>(
				"get_location_logger_status",
			);
			setRustLoggerStatus(status);
		} catch (error) {
			console.warn("Failed to refresh Rust logger status:", error);
			setRustLoggerError(
				error instanceof Error ? error.message : "Failed to get status",
			);
		}
	}, []);

	// Start Rust location logger
	const startRustLogger = useCallback(
		async (config: TauriLocationLoggerConfig) => {
			setRustLoggerLoading(true);
			setRustLoggerError(null);

			try {
				if (!isAuthenticated || !token) {
					throw new Error("Authentication required to start location logging");
				}

				await invoke("start_location_logging", {
					config,
					authToken: token,
				});

				await refreshRustStatus();
			} catch (error) {
				const errorMessage =
					error instanceof Error ? error.message : "Failed to start logging";
				setRustLoggerError(errorMessage);
				throw error;
			} finally {
				setRustLoggerLoading(false);
			}
		},
		[isAuthenticated, token, refreshRustStatus],
	);

	// Stop Rust location logger
	const stopRustLogger = useCallback(async () => {
		setRustLoggerLoading(true);
		setRustLoggerError(null);

		try {
			await invoke("stop_location_logging");
			await refreshRustStatus();
		} catch (error) {
			const errorMessage =
				error instanceof Error ? error.message : "Failed to stop logging";
			setRustLoggerError(errorMessage);
			throw error;
		} finally {
			setRustLoggerLoading(false);
		}
	}, [refreshRustStatus]);

	// Request all required permissions
	const requestAllPermissions = useCallback(async (): Promise<boolean> => {
		setIsLoading(true);
		setError(null);

		try {
			const perms = await requestPermissions([
				"location",
				"backgroundLocation",
			]);

			setPermissions(perms);

			const hasAllPermissions =
				perms.location === "granted" && perms.backgroundLocation === "granted";

			if (!hasAllPermissions) {
				const errorMessage =
					"Background location permissions required for continuous logging";
				setError(errorMessage);
				onError?.(errorMessage);
			}

			return hasAllPermissions;
		} catch (err) {
			const errorMessage = `Failed to request permissions: ${err}`;
			setError(errorMessage);
			onError?.(errorMessage);
			return false;
		} finally {
			setIsLoading(false);
		}
	}, [onError]);

	// Start the coordinated background location logging system
	const startBackgroundLocationLogging = useCallback(
		async (options?: BackgroundLocationOptions) => {
			setIsStarting(true);
			setError(null);

			try {
				// Check authentication first
				if (!isAuthenticated || !token) {
					throw new Error(
						"Authentication required for background location logging",
					);
				}

				// Check permissions
				const currentPermissions =
					permissions || (await checkCurrentPermissions());
				if (currentPermissions.backgroundLocation !== "granted") {
					throw new Error("Background location permission required");
				}

				const locationOptions = { ...defaultOptions, ...options };

				console.log(
					"Starting coordinated background location logging system...",
				);

				// Step 1: Start Rust location logger (for backend sync)
				console.log("Starting Rust location logger...");
				await startRustLogger({
					interval_seconds: Math.max(locationOptions.intervalMs / 1000, 3), // Convert to seconds, min 3s
					high_accuracy: locationOptions.enableHighAccuracy,
					timeout_ms: 15000,
					max_age_ms: 30000,
					min_accuracy_meters: 100.0,
				});

				// Step 2: Start Android foreground service (for reliable location capture)
				console.log("Starting Android foreground service...");
				await startBackgroundLocation(locationOptions);

				// Refresh status
				await refreshStatus();

				const finalSystemRunning = await Promise.all([
					checkAndroidServiceStatus(),
					refreshRustStatus(),
				]).then(
					([androidRunning]) => androidRunning && rustLoggerStatus?.is_running,
				);

				if (!finalSystemRunning) {
					throw new Error("System failed to start properly");
				}

				console.log("Background location logging system started successfully!");
				onStatusChange?.(true);
			} catch (err) {
				const errorMessage = `Failed to start background location logging: ${err}`;
				setError(errorMessage);
				onError?.(errorMessage);

				// Attempt cleanup on failure
				try {
					// Stop both systems in parallel without using the main stop function
					const stopPromises = [];
					if (isAndroidServiceRunning) {
						stopPromises.push(stopBackgroundLocation());
					}
					if (isRustLoggerRunning) {
						stopPromises.push(stopRustLogger());
					}
					await Promise.allSettled(stopPromises);
				} catch (cleanupError) {
					console.error("Failed to cleanup after start failure:", cleanupError);
				}

				throw err;
			} finally {
				setIsStarting(false);
			}
		},
		[
			isAuthenticated,
			token,
			permissions,
			defaultOptions,
			checkCurrentPermissions,
			startRustLogger,
			checkAndroidServiceStatus,
			refreshRustStatus,
			rustLoggerStatus?.is_running,
			isAndroidServiceRunning,
			isRustLoggerRunning,
			stopRustLogger,
			startRustLogger,
			onError,
			onStatusChange,
		],
	);

	// Refresh all status
	const refreshStatus = useCallback(async () => {
		await Promise.all([
			checkCurrentPermissions(),
			checkAndroidServiceStatus(),
			refreshRustStatus(),
		]);
	}, [checkCurrentPermissions, checkAndroidServiceStatus, refreshRustStatus]);

	// Stop the coordinated background location logging system
	const stopBackgroundLocationLogging = useCallback(async () => {
		setIsStopping(true);
		setError(null);

		try {
			console.log("Stopping coordinated background location logging system...");

			// Stop both systems in parallel
			const stopPromises = [];

			if (isAndroidServiceRunning) {
				console.log("Stopping Android foreground service...");
				stopPromises.push(stopBackgroundLocation());
			}

			if (isRustLoggerRunning) {
				console.log("Stopping Rust location logger...");
				stopPromises.push(stopRustLogger());
			}

			await Promise.allSettled(stopPromises);

			// Refresh status
			await refreshStatus();

			console.log("Background location logging system stopped successfully");
			onStatusChange?.(false);
		} catch (err) {
			const errorMessage = `Failed to stop background location logging: ${err}`;
			setError(errorMessage);
			onError?.(errorMessage);
		} finally {
			setIsStopping(false);
		}
	}, [
		isAndroidServiceRunning,
		isRustLoggerRunning,
		stopRustLogger,
		refreshStatus,
		onError,
		onStatusChange,
	]);

	// Initialize on mount
	useEffect(() => {
		refreshStatus();
	}, [refreshStatus]);

	// Auto-start if configured and everything is ready
	useEffect(() => {
		if (
			autoStart &&
			isAuthenticated &&
			token &&
			permissions?.backgroundLocation === "granted" &&
			!isSystemRunning &&
			!isStarting &&
			!isLoading
		) {
			startBackgroundLocationLogging().catch((error) => {
				console.error("Auto-start failed:", error);
			});
		}
	}, [
		autoStart,
		isAuthenticated,
		token,
		permissions?.backgroundLocation,
		isSystemRunning,
		isStarting,
		isLoading,
		startBackgroundLocationLogging,
	]);

	// Monitor system status and call status change callback
	useEffect(() => {
		onStatusChange?.(isSystemRunning);
	}, [isSystemRunning, onStatusChange]);

	// Handle errors from Rust logger
	useEffect(() => {
		if (rustLoggerError) {
			setError(rustLoggerError);
			onError?.(rustLoggerError);
		}
	}, [rustLoggerError, onError]);

	// Initialize Rust logger status on mount
	useEffect(() => {
		refreshRustStatus();
	}, [refreshRustStatus]);

	// Periodic status check when system is running
	useEffect(() => {
		if (!isSystemRunning) return;

		const interval = setInterval(() => {
			refreshStatus();
		}, 30000); // Check every 30 seconds

		return () => clearInterval(interval);
	}, [isSystemRunning, refreshStatus]);

	return {
		// Permission state
		permissions,

		// Service state
		isAndroidServiceRunning,
		isRustLoggerRunning,
		isSystemRunning,

		// Loading states
		isLoading: isLoading || rustLoggerLoading,
		isStarting,
		isStopping,

		// Error state
		error: error || rustLoggerError,

		// Actions
		startBackgroundLocationLogging,
		stopBackgroundLocationLogging,
		requestAllPermissions,
		refreshStatus,

		// Status info
		totalPositionsLogged,
		lastLogTime,
		sessionId,
	};
};

/**
 * Utility function to get system status description
 */
export const getBackgroundLocationLoggerStatusText = (
	isSystemRunning: boolean,
	isAndroidServiceRunning: boolean,
	isRustLoggerRunning: boolean,
): string => {
	if (isSystemRunning) {
		return "🟢 Active - Logging locations to backend";
	}

	if (isAndroidServiceRunning && !isRustLoggerRunning) {
		return "🟡 Partial - GPS active, backend sync stopped";
	}

	if (!isAndroidServiceRunning && isRustLoggerRunning) {
		return "🟡 Partial - Backend ready, GPS service stopped";
	}

	return "🔴 Stopped - No location logging active";
};

/**
 * Get battery usage tips based on current settings
 */
export const getBatteryOptimizationTips = (
	options: BackgroundLocationOptions,
) => {
	const tips = [];

	if (options.intervalMs < 10000) {
		tips.push(
			"Consider increasing interval to 10+ seconds for better battery life",
		);
	}

	if (options.enableHighAccuracy) {
		tips.push(
			"High accuracy GPS uses more battery - disable if precision isn't critical",
		);
	}

	tips.push(
		"Location tracking shows a persistent notification - this is required by Android",
	);
	tips.push(
		"Check device battery optimization settings if tracking stops unexpectedly",
	);

	return tips;
};
