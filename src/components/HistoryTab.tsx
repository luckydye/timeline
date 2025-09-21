import type React from "react";
import type { LocationPoint } from "../types";
import { LoadingOverlay } from "./LoadingOverlay";
import { LocationControls } from "./LocationControls";

/**
 * Combined History tab with date controls and unified background location logger
 * Provides date range selection and integrated location logging system
 */
export const HistoryTab: React.FC<{
	onDateChange: (fromDate?: Date, toDate?: Date) => void;
	isLoading: boolean;
	locationData: LocationPoint[];
}> = ({ onDateChange, isLoading, locationData }) => {
	return (
		<div className="bg-white min-h-0 space-y-6">
			<LocationControls
				onDateChange={onDateChange}
				locationData={locationData}
			/>

			{/* Loading Overlay */}
			<LoadingOverlay
				isVisible={isLoading}
				message="Loading location data..."
			/>
		</div>
	);
};
