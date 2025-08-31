import React from 'react';

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
}

/**
 * Loading overlay component that displays a loading message
 */
export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = 'Loading location history...',
}) => {
  if (!isVisible) return null;

  return (
    <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-white p-8 rounded-lg shadow-lg z-[1000]">
      <div className="flex items-center space-x-3">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
        <p className="text-gray-700">{message}</p>
      </div>
    </div>
  );
};
