import { useCallback, useEffect, useState } from "react";

const getViewportSize = () => {
	if (window.visualViewport) {
		return [window.visualViewport.width, window.visualViewport.height] as const;
	}

	return [window.innerWidth, window.innerHeight] as const;
};

export function useVisualViewport() {
	const [viewportSize, setViewportSize] = useState(getViewportSize());

	const updateViewportSize = useCallback(() => {
		setViewportSize(getViewportSize());
		setTimeout(() => {
			setViewportSize(getViewportSize());
		}, 250);
	}, []);

	useEffect(() => {
		updateViewportSize();

		window.visualViewport?.addEventListener("resize", updateViewportSize);
		window.addEventListener("orientationchange", updateViewportSize);
		window.addEventListener("resize", updateViewportSize);

		return () => {
			window.visualViewport?.removeEventListener("resize", updateViewportSize);
			window.removeEventListener("orientationchange", updateViewportSize);
			window.removeEventListener("resize", updateViewportSize);
		};
	}, [updateViewportSize]);

	return viewportSize;
}
