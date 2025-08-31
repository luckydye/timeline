import React from "react";
import type { User } from "../../hooks/useAuth";

interface AuthStatusProps {
  isAuthenticated: boolean;
  user: User | null;
  onLogout: () => void;
}

/**
 * Mobile-first authentication status component
 * Shows compact status info and logout functionality
 */
export const AuthStatus: React.FC<AuthStatusProps> = ({
  isAuthenticated,
  user,
  onLogout,
}) => {
  if (!isAuthenticated) {
    return null; // Don't show anything when not authenticated
  }

  return (
    <div className="fixed top-12 left-4 right-4 z-50 flex items-center justify-between">
      {/* Status Info */}
      <div className="flex items-center space-x-2 bg-white/90 backdrop-blur-sm rounded-xl px-3 py-2 shadow-lg border border-gray-200/50">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        <span className="text-sm font-medium text-gray-800 truncate max-w-[150px] sm:max-w-[200px]">
          {user?.email ? user.email.split("@")[0] : "Authenticated"}
        </span>
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="bg-white/90 backdrop-blur-sm hover:bg-red-50 active:bg-red-100 rounded-xl p-2.5 shadow-lg border border-gray-200/50 transition-all duration-200 group"
        title="Logout"
      >
        <svg
          className="w-4 h-4 text-gray-600 group-hover:text-red-600 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
          />
        </svg>
      </button>
    </div>
  );
};
