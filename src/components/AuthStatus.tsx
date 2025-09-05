import React, { useState, useRef, useEffect } from "react";
import type { User } from "../../hooks/useAuth";
import { API_CONFIG } from "../config";

interface AuthStatusProps {
  isAuthenticated: boolean;
  user: User | null;
  onLogout: () => void;
}

/**
 * Mobile-first authentication status component
 * Shows compact status info with profile image and popover logout functionality
 */
export const AuthStatus: React.FC<AuthStatusProps> = ({
  isAuthenticated,
  user,
  onLogout,
}) => {
  const [showPopover, setShowPopover] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        popoverRef.current &&
        buttonRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setShowPopover(false);
      }
    };

    if (showPopover) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showPopover]);

  // Get user initials for fallback avatar
  const getUserInitials = (user: User): string => {
    if (user.name) {
      return user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    return "U";
  };
  if (!isAuthenticated) {
    return null; // Don't show anything when not authenticated
  }

  return (
    <div className="fixed top-12 left-4 right-4 z-50 flex items-center justify-between pointer-events-none">
      {/* Status Info */}
      <div></div>

      {/* Profile Button with Popover */}
      <div className="relative pointer-events-auto">
        <button
          ref={buttonRef}
          onClick={() => setShowPopover(!showPopover)}
          className="bg-white/90 backdrop-blur-sm hover:bg-gray-50 active:bg-gray-100 rounded-full p-0.5 shadow-lg border border-gray-200/50 transition-all duration-200 group"
          title="Profile Menu"
        >
          {/* Profile Image or Avatar */}
          {user?.image ? (
            <img
              src={`${API_CONFIG.BASE_URL}${user.image.url}`}
              alt="Profile"
              className="w-10 h-10 rounded-full object-cover"
              onError={(e) => {
                // Fallback to initials if image fails to load
                const target = e.target as HTMLImageElement;
                target.style.display = "none";
                const fallback = target.nextElementSibling as HTMLDivElement;
                if (fallback) fallback.style.display = "flex";
              }}
            />
          ) : null}

          {/* Fallback Avatar with Initials */}
          <div
            className={`w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold ${
              user?.image ? "hidden" : "flex"
            }`}
            style={{ display: user?.image ? "none" : "flex" }}
          >
            {getUserInitials(user)}
          </div>
        </button>

        {/* Popover */}
        {showPopover && (
          <div
            ref={popoverRef}
            className="absolute right-0 top-full mt-2 w-48 bg-white/95 backdrop-blur-sm rounded-xl shadow-lg border border-gray-200/50 py-2 z-50"
          >
            {/* User Info */}
            <div className="px-4 py-2 border-b border-gray-100">
              <div className="text-sm font-medium text-gray-800 truncate">
                {user?.name || user?.email?.split("@")[0] || "User"}
              </div>
              {user?.email && (
                <div className="text-xs text-gray-500 truncate">
                  {user.email}
                </div>
              )}
            </div>

            {/* Logout Button */}
            <button
              onClick={() => {
                setShowPopover(false);
                onLogout();
              }}
              className="w-full flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors group"
            >
              <svg
                className="w-4 h-4 mr-2 text-red-500 group-hover:text-red-600 transition-colors"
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
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
