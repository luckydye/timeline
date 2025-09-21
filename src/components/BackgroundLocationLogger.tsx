import type React from "react";
import { useState } from "react";
import {
	getBackgroundLocationLoggerStatusText,
	getBatteryOptimizationTips,
	useBackgroundLocationLogger,
} from "../hooks/useBackgroundLocationLogger";
import { useToast } from "./Toast";

interface BackgroundLocationLoggerProps {
	className?: string;
}

export const BackgroundLocationLogger: React.FC<
	BackgroundLocationLoggerProps
> = ({ className = "" }) => {
	const [options, setOptions] = useState({
		enableHighAccuracy: false,
		intervalMs: 15000,
	});

	const { showSuccess, showError, showWarning } = useToast();

	const {
		permissions,
		isAndroidServiceRunning,
		isRustLoggerRunning,
		isSystemRunning,
		isLoading,
		isStarting,
		isStopping,
		error,
		startBackgroundLocationLogging,
		stopBackgroundLocationLogging,
		requestAllPermissions,
		refreshStatus,
		totalPositionsLogged,
		lastLogTime,
		sessionId,
	} = useBackgroundLocationLogger({
		defaultOptions: options,
		onError: (error) => showError(error),
		onStatusChange: (isRunning) => {
			if (isRunning) {
				showSuccess("Background location logging started!");
			}
		},
	});

	const handleRequestPermissions = async () => {
		try {
			const granted = await requestAllPermissions();
			if (granted) {
				showSuccess("All permissions granted! Ready to start logging.");
			} else {
				showWarning("Some permissions were denied. Check settings manually.");
			}
		} catch (error) {
			showError("Failed to request permissions");
		}
	};

	const handleStartLogging = async () => {
		try {
			await startBackgroundLocationLogging(options);
		} catch (error) {
			// Error already handled by hook
		}
	};

	const handleStopLogging = async () => {
		try {
			await stopBackgroundLocationLogging();
			showSuccess("Background location logging stopped");
		} catch (error) {
			// Error already handled by hook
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

	const statusText = getBackgroundLocationLoggerStatusText(
		isSystemRunning,
		isAndroidServiceRunning,
		isRustLoggerRunning,
	);

	const batteryTips = getBatteryOptimizationTips(options);
	const hasRequiredPermissions = permissions?.backgroundLocation === "granted";
	const canStart = hasRequiredPermissions && !isSystemRunning;
	const canStop = isSystemRunning;

	return (
		<div className={`bg-white rounded-lg shadow-sm border p-4 ${className}`}>
			<h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
				<div className="w-3 h-3 bg-purple-500 rounded-full"></div>
				Background Location Logger
			</h3>

			{/* System Status Overview */}
			<div className="mb-4 p-3 bg-gray-50 rounded-lg">
				<h4 className="text-sm font-medium text-gray-700 mb-2">
					System Status
				</h4>
				<div className="space-y-2">
					<div className="flex items-center justify-between">
						<span className="text-sm text-gray-600">Overall:</span>
						<span className="text-sm font-medium">{statusText}</span>
					</div>
					<div className="flex items-center justify-between text-xs text-gray-500">
						<span>Android Service:</span>
						<span
							className={
								isAndroidServiceRunning ? "text-green-600" : "text-red-600"
							}
						>
							{isAndroidServiceRunning ? "Running" : "Stopped"}
						</span>
					</div>
					<div className="flex items-center justify-between text-xs text-gray-500">
						<span>Backend Logger:</span>
						<span
							className={
								isRustLoggerRunning ? "text-green-600" : "text-red-600"
							}
						>
							{isRustLoggerRunning ? "Running" : "Stopped"}
						</span>
					</div>
				</div>
			</div>

			{/* Statistics */}
			{isSystemRunning && (
				<div className="mb-4">
					<h4 className="text-sm font-medium text-gray-700 mb-2">Statistics</h4>
					<div className="grid grid-cols-2 gap-4 text-xs">
						<div>
							<span className="text-gray-500">Positions Logged:</span>
							<div className="font-mono font-semibold text-green-600">
								{totalPositionsLogged.toLocaleString()}
							</div>
						</div>
						<div>
							<span className="text-gray-500">Last Update:</span>
							<div className="font-mono text-xs text-gray-600">
								{lastLogTime
									? new Date(lastLogTime).toLocaleTimeString()
									: "Never"}
							</div>
						</div>
					</div>
					{sessionId && (
						<div className="mt-2 text-xs">
							<span className="text-gray-500">Session:</span>
							<span className="font-mono text-gray-600 ml-1">
								{sessionId.substring(0, 8)}...
							</span>
						</div>
					)}
				</div>
			)}

			{/* Permission Status */}
			<div className="mb-4">
				<h4 className="text-sm font-medium text-gray-700 mb-2">Permissions</h4>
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

			{/* Configuration Options */}
			{!isSystemRunning && (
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
								className="mr-2"
							/>
							<span className="text-sm text-gray-600">
								High Accuracy GPS
								<span className="text-xs text-gray-400 block">
									More precise but uses more battery
								</span>
							</span>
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
								className="w-full"
							/>
							<div className="flex justify-between text-xs text-gray-400 mt-1">
								<span>5s (high battery use)</span>
								<span>60s (battery friendly)</span>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Action Buttons */}
			<div className="space-y-2">
				{!hasRequiredPermissions && (
					<button
						type="button"
						onClick={handleRequestPermissions}
						disabled={isLoading}
						className="w-full px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
					>
						{isLoading ? "Requesting..." : "Request Permissions"}
					</button>
				)}

				{hasRequiredPermissions && (
					<div className="flex gap-2">
						{canStart && (
							<button
								type="button"
								onClick={handleStartLogging}
								disabled={isStarting || isLoading}
								className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
							>
								{isStarting ? "Starting..." : "Start Logging"}
							</button>
						)}

						{canStop && (
							<button
								type="button"
								onClick={handleStopLogging}
								disabled={isStopping || isLoading}
								className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
							>
								{isStopping ? "Stopping..." : "Stop Logging"}
							</button>
						)}

						<button
							type="button"
							onClick={refreshStatus}
							disabled={isLoading}
							className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
						>
							Refresh
						</button>
					</div>
				)}
			</div>

			{/* Error Display */}
			{error && (
				<div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
					<p className="text-sm text-red-700">
						<strong>Error:</strong> {error}
					</p>
				</div>
			)}

			{/* Battery Tips */}
			<div className="mt-4 p-3 bg-blue-50 rounded-lg">
				<h5 className="text-xs font-medium text-blue-800 mb-2">
					G'day! Battery Optimization Tips:
				</h5>
				<ul className="text-xs text-blue-700 space-y-1">
					{batteryTips.map((tip, index) => (
						<li key={index} className="flex items-start gap-1">
							<span className="text-blue-500 mt-0.5">•</span>
							<span>{tip}</span>
						</li>
					))}
				</ul>
			</div>

			{/* System Info */}
			<div className="mt-3 p-3 bg-purple-50 rounded-lg">
				<p className="text-xs text-purple-700">
					<strong>How it works:</strong> Android foreground service captures GPS
					locations reliably (even when phone is locked), then the Rust backend
					batches and sends them to your server. Fair dinkum reliable location
					tracking!
				</p>
			</div>
		</div>
	);
};
