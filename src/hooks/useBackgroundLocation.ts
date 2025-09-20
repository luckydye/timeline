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

interface UseBackgroundLocationReturn {
	permissions: PermissionStatus | null;
	isRunning: boolean;
	isLoading: boolean;
	error: string | null;
	startTracking: (options?: BackgroundLocationOptions) => Promise<void>;
	stopTracking: () => Promise<void>;
	requestPermissions: () => Promise<boolean>;
	refreshStatus: () => Promise<void>;
}

interface UseBackgroundLocationOptions {
	autoStart?: boolean;
	defaultOptions?: BackgroundLocationOptions;
	onLocationUpdate?: (location: any) => void;
	onError?: (error: string) => void;
}

/**
 * Custom hook for managing background location tracking with foreground service
 *
 * G'day mate! This hook handles all the nitty-gritty of background location:
 * - Permission management
 * - Service lifecycle
 * - Error handling
 * - Status monitoring
 */
export const useBackgroundLocation = ({
	autoStart = false,
	defaultOptions = {
		enableHighAccuracy: false,
		intervalMs: 15000,
	},
	onLocationUpdate,
	onError,
}: UseBackgroundLocationOptions = {}): UseBackgroundLocationReturn => {
	const [permissions, setPermissions] = useState<PermissionStatus | null>(null);
	const [isRunning, setIsRunning] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	// Check current permissions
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

	// Check service status
	const checkServiceStatus = useCallback(async () => {
		try {
			const status: BackgroundLocationStatus =
				await isBackgroundLocationRunning();
			setIsRunning(status.isRunning);
			return status.isRunning;
		} catch (err) {
			const errorMessage = "Failed to check service status";
			setError(errorMessage);
			onError?.(errorMessage);
			return false;
		}
	}, [onError]);

	// Request location permissions
	const handleRequestPermissions = useCallback(async (): Promise<boolean> => {
		setIsLoading(true);
		setError(null);

		try {
			const perms = await requestPermissions([
				"location",
				"backgroundLocation",
			]);

			setPermissions(perms);

			// Return true if we have background location permission
			const hasBackgroundPermission = perms.backgroundLocation === "granted";

			if (!hasBackgroundPermission) {
				const errorMessage =
					perms.location === "granted"
						? "Background location permission required for continuous tracking"
						: "Location permissions denied";
				setError(errorMessage);
				onError?.(errorMessage);
			}

			return hasBackgroundPermission;
		} catch (err) {
			const errorMessage = `Failed to request permissions: ${err}`;
			setError(errorMessage);
			onError?.(errorMessage);
			return false;
		} finally {
			setIsLoading(false);
		}
	}, [onError]);

	// Start background tracking
	const startTracking = useCallback(
		async (options?: BackgroundLocationOptions) => {
			setIsLoading(true);
			setError(null);

			try {
				// Check permissions first
				const currentPermissions =
					permissions || (await checkCurrentPermissions());

				if (currentPermissions.backgroundLocation !== "granted") {
					const errorMessage = "Background location permission required";
					setError(errorMessage);
					onError?.(errorMessage);
					return;
				}

				// Use provided options or defaults
				const trackingOptions = { ...defaultOptions, ...options };

				await startBackgroundLocation(trackingOptions);
				setIsRunning(true);

				console.log(
					"Background location tracking started with options:",
					trackingOptions,
				);
			} catch (err) {
				const errorMessage = `Failed to start background location: ${err}`;
				setError(errorMessage);
				onError?.(errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[permissions, checkCurrentPermissions, defaultOptions, onError],
	);

	// Stop background tracking
	const stopTracking = useCallback(async () => {
		setIsLoading(true);
		setError(null);

		try {
			await stopBackgroundLocation();
			setIsRunning(false);
			console.log("Background location tracking stopped");
		} catch (err) {
			const errorMessage = `Failed to stop background location: ${err}`;
			setError(errorMessage);
			onError?.(errorMessage);
		} finally {
			setIsLoading(false);
		}
	}, [onError]);

	// Refresh status (permissions and service state)
	const refreshStatus = useCallback(async () => {
		await Promise.all([checkCurrentPermissions(), checkServiceStatus()]);
	}, [checkCurrentPermissions, checkServiceStatus]);

	// Initialize on mount
	useEffect(() => {
		refreshStatus();
	}, [refreshStatus]);

	// Auto-start if configured and permissions are available
	useEffect(() => {
		if (
			autoStart &&
			permissions?.backgroundLocation === "granted" &&
			!isRunning &&
			!isLoading
		) {
			startTracking();
		}
	}, [autoStart, permissions, isRunning, isLoading, startTracking]);

	// Monitor service status periodically (every 30 seconds)
	useEffect(() => {
		const interval = setInterval(() => {
			checkServiceStatus();
		}, 30000);

		return () => clearInterval(interval);
	}, [checkServiceStatus]);

	return {
		permissions,
		isRunning,
		isLoading,
		error,
		startTracking,
		stopTracking,
		requestPermissions: handleRequestPermissions,
		refreshStatus,
	};
};

// Utility function to get permission status display text
export const getPermissionStatusText = (status: string | undefined): string => {
	switch (status) {
		case "granted":
			return "✅ Granted";
		case "denied":
			return "❌ Denied";
		case "prompt":
			return "⏳ Needs approval";
		default:
			return "❓ Unknown";
	}
};

// Utility function to get background location requirements info
export const getBackgroundLocationInfo = () => ({
	requirements: [
		"Location permission (ACCESS_FINE_LOCATION or ACCESS_COARSE_LOCATION)",
		"Background location permission (ACCESS_BACKGROUND_LOCATION)",
		"Foreground service permission (FOREGROUND_SERVICE)",
		"Location foreground service permission (FOREGROUND_SERVICE_LOCATION)",
		"Notification permission (POST_NOTIFICATIONS) - Android 13+",
	],
	batteryTips: [
		"Use longer intervals (15-60 seconds) to save battery",
		"Disable high accuracy mode when precision isn't critical",
		"Stop tracking when not needed",
		"Monitor battery usage in device settings",
	],
	limitations: [
		"Shows persistent notification while running (required by Android)",
		"May be affected by device battery optimization settings",
		"Requires Google Play Services for location providers",
		"Background location permission requires special approval from users on Android 10+",
	],
});

/**
 * Usage Example:
 *
 * ```typescript
 * const MyLocationComponent = () => {
 *   const {
 *     permissions,
 *     isRunning,
 *     isLoading,
 *     error,
 *     startTracking,
 *     stopTracking,
 *     requestPermissions
 *   } = useBackgroundLocation({
 *     defaultOptions: {
 *       enableHighAccuracy: true,
 *       intervalMs: 10000
 *     },
 *     onError: (error) => console.error('Background location error:', error)
 *   });
 *
 *   return (
 *     <div>
 *       <p>Status: {isRunning ? 'Running' : 'Stopped'}</p>
 *       <p>Permissions: {getPermissionStatusText(permissions?.backgroundLocation)}</p>
 *
 *       {permissions?.backgroundLocation !== 'granted' && (
 *         <button onClick={requestPermissions}>
 *           Request Permissions
 *         </button>
 *       )}
 *
 *       {permissions?.backgroundLocation === 'granted' && (
 *         <button onClick={() => isRunning ? stopTracking() : startTracking()}>
 *           {isRunning ? 'Stop' : 'Start'} Tracking
 *         </button>
 *       )}
 *
 *       {error && <p style={{ color: 'red' }}>Error: {error}</p>}
 *     </div>
 *   );
 * };
 * ```
 */
