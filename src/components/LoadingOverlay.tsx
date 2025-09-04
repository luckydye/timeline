import React from "react";
import loaderUrl from "../assets/loader.riv?url";
import { useRive } from "@rive-app/react-canvas";

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

/**
 * Loading overlay component that displays a loading message
 */
export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = "Loading location history...",
}) => {
  const { rive, RiveComponent } = useRive({
    src: loaderUrl,
    autoplay: true,
  });

  if (!isVisible) return null;

  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[1000]">
      <div className="flex items-center space-x-3">
        <RiveComponent className="w-[200px] h-[200px]" />
      </div>
    </div>
  );
};
