import type React from "react";
import { useEffect, useState } from "react";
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
import { useToast } from "./Toast";

interface BackgroundLocationControllerProps {
	className?: string;
}

export const BackgroundLocationController: React.FC<
	BackgroundLocationControllerProps
> = ({ className = "" }) => {
	const [permissions, setPermissions] = useState<PermissionStatus | null>(null);
	const [isRunning, setIsRunning] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [options, setOptions] = useState<BackgroundLocationOptions>({
		enableHighAccuracy: false,
		intervalMs: 10000,
	});

	const { showSuccess, showError, showWarning } = useToast();

	const checkCurrentPermissions = async () => {
		try {
			const perms = await checkPermissions();
			setPermissions(perms);
		} catch (error) {
			console.error("Failed to check permissions:", error);
			showError("Failed to check location permissions");
		}
	};

	const checkServiceStatus = async () => {
		try {
			const status: BackgroundLocationStatus =
				await isBackgroundLocationRunning();
			setIsRunning(status.isRunning);
		} catch (error) {
			console.error("Failed to check service status:", error);
		}
	};

	// Check permissions and service status on mount
	useEffect(() => {
		checkServiceStatus();
		checkCurrentPermissions();
	}, []);

	const handleRequestPermissions = async () => {
		setIsLoading(true);
		try {
			const perms = await requestPermissions([
				"location",
				"backgroundLocation",
			]);
			setPermissions(perms);

			if (perms.backgroundLocation === "granted") {
				showSuccess("Background location permissions granted!");
			} else if (perms.location === "granted") {
				showWarning(
					"Location permission granted, but background location still needs approval",
				);
			} else {
				showError("Location permissions denied");
			}
		} catch (error) {
			console.error("Failed to request permissions:", error);
			showError("Failed to request permissions");
		} finally {
			setIsLoading(false);
		}
	};

	const handleStartBackgroundLocation = async () => {
		if (
			!permissions?.backgroundLocation ||
			permissions.backgroundLocation !== "granted"
		) {
			showError("Background location permission required");
			return;
		}

		setIsLoading(true);
		try {
			await startBackgroundLocation(options);
			setIsRunning(true);
			showSuccess("Background location tracking started!");
		} catch (error) {
			console.error("Failed to start background location:", error);
			showError(`Failed to start background location: ${error}`);
		} finally {
			setIsLoading(false);
		}
	};

	const handleStopBackgroundLocation = async () => {
		setIsLoading(true);
		try {
			await stopBackgroundLocation();
			setIsRunning(false);
			showSuccess("Background location tracking stopped");
		} catch (error) {
			console.error("Failed to stop background location:", error);
			showError(`Failed to stop background location: ${error}`);
		} finally {
			setIsLoading(false);
		}
	};

	const getPermissionBadge = (permissionState: string | undefined) => {
		switch (permissionState) {
			case "granted":
				return (
					<span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">
						✓ Granted
					</span>
				);
			case "denied":
				return (
					<span className="px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
						✗ Denied
					</span>
				);
			case "prompt":
				return (
					<span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
						⚠ Prompt
					</span>
				);
			default:
				return (
					<span className="px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded-full">
						? Unknown
					</span>
				);
		}
	};

	return (
		<div className={`bg-white rounded-lg`}>
			<h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
				<div className="w-3 h-3 bg-blue-500 rounded-full"></div>
				Background Location
			</h3>

			{/* Permission Status */}
			<div className="mb-4">
				<h4 className="text-sm font-medium text-gray-700 mb-2">
					Permissions Status
				</h4>
				<div className="space-y-2">
					<div className="flex items-center justify-between">
						<span className="text-sm text-gray-600">Location:</span>
						{getPermissionBadge(permissions?.location)}
					</div>
					<div className="flex items-center justify-between">
						<span className="text-sm text-gray-600">Background:</span>
						{getPermissionBadge(permissions?.backgroundLocation)}
					</div>
				</div>
			</div>

			{/* Service Status */}
			<div className="mb-4">
				<div className="flex items-center justify-between">
					<span className="text-sm font-medium text-gray-700">
						Service Status:
					</span>
					<span
						className={`px-2 py-1 text-xs rounded-full ${
							isRunning
								? "bg-green-100 text-green-800"
								: "bg-gray-100 text-gray-600"
						}`}
					>
						{isRunning ? "🟢 Running" : "⭕ Stopped"}
					</span>
				</div>
			</div>

			{/* Configuration Options */}
			<div className="mb-4">
				<h4 className="text-sm font-medium text-gray-700 mb-2">Settings</h4>
				<div className="space-y-3">
					<label className="flex items-center">
						<input
							type="checkbox"
							checked={options.enableHighAccuracy}
							onChange={(e) =>
								setOptions((prev) => ({
									...prev,
									enableHighAccuracy: e.target.checked,
								}))
							}
							disabled={isRunning}
							className="mr-2"
						/>
						<span className="text-sm text-gray-600">High Accuracy GPS</span>
					</label>

					<div>
						<label
							htmlFor="interval-slider"
							className="text-sm text-gray-600 block mb-1"
						>
							Update Interval: {options.intervalMs / 1000}s
						</label>
						<input
							id="interval-slider"
							type="range"
							min="5000"
							max="60000"
							step="5000"
							value={options.intervalMs}
							onChange={(e) =>
								setOptions((prev) => ({
									...prev,
									intervalMs: Number(e.target.value),
								}))
							}
							disabled={isRunning}
							className="w-full"
						/>
					</div>
				</div>
			</div>

			{/* Action Buttons */}
			<div className="space-y-2">
				{(!permissions?.backgroundLocation ||
					permissions.backgroundLocation !== "granted") && (
					<button
						type="button"
						onClick={handleRequestPermissions}
						disabled={isLoading}
						className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
					>
						{isLoading ? "Requesting..." : "Request Permissions"}
					</button>
				)}

				{permissions?.backgroundLocation === "granted" && (
					<div className="flex gap-2">
						<button
							type="button"
							onClick={
								isRunning
									? handleStopBackgroundLocation
									: handleStartBackgroundLocation
							}
							disabled={isLoading}
							className={`flex-1 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
								isRunning
									? "bg-red-500 text-white hover:bg-red-600"
									: "bg-green-500 text-white hover:bg-green-600"
							}`}
						>
							{isLoading
								? isRunning
									? "Stopping..."
									: "Starting..."
								: isRunning
									? "Stop Tracking"
									: "Start Tracking"}
						</button>

						<button
							type="button"
							onClick={checkServiceStatus}
							disabled={isLoading}
							className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
						>
							Refresh
						</button>
					</div>
				)}
			</div>
		</div>
	);
};
