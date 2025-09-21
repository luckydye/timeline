import type React from "react";
import { useCallback, useState } from "react";
import type { LocationPoint } from "../types";
import { DistanceChart } from "./DistanceChart";
import { LocationControls } from "./LocationControls";
import { LocationStats } from "./LocationStats";

/**
 * Combined History tab with date controls and unified background location logger
 * Provides date range selection and integrated location logging system
 */
export const HistoryTab: React.FC<{
	onDateChange: (fromDate?: Date, toDate?: Date) => void;
	isLoading: boolean;
	locationData: LocationPoint[];
}> = (props) => {
	const [fromDate, setFromDate] = useState<Date>();
	const [toDate, setToDate] = useState<Date>();

	const onDateChangeInternal = useCallback(
		(fromDate?: Date, toDate?: Date) => {
			setFromDate(fromDate);
			setToDate(toDate);

			props.onDateChange(fromDate, toDate);
		},
		[props.onDateChange],
	);

	return (
		<div className="relative bg-white min-h-0 space-y-6">
			<LocationStats
				locationData={props.locationData}
				fromDate={fromDate}
				toDate={toDate}
			/>

			<DistanceChart
				locationData={props.locationData}
				fromDate={fromDate}
				toDate={toDate}
			/>

			<LocationControls onDateChange={onDateChangeInternal} />

			<div
				className="absolute bg-white/20 inset-0"
				hidden={!props.isLoading}
			></div>
		</div>
	);
};
