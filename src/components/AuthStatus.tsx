import type React from "react";
import type { User } from "../../hooks/useAuth";

interface AuthStatusProps {
  isAuthenticated: boolean;
  user: User | null;
  onLogout: () => void;
}

/**
 * Component that displays the current authentication status and provides logout functionality
 */
export const AuthStatus: React.FC<AuthStatusProps> = ({
  isAuthenticated,
  user,
  onLogout,
}) => {
  return (
    <div className="fixed top-4 right-4 z-50 flex items-center space-x-2 bg-white p-2 rounded shadow">
      <span
        className={`text-sm ${
          isAuthenticated ? "text-green-600" : "text-red-600"
        }`}
      >
        {isAuthenticated
          ? user?.email
            ? `Logged in as ${user.email}`
            : "Authenticated"
          : "Not authenticated"}
      </span>

      {isAuthenticated && (
        <button
          type="button"
          onClick={onLogout}
          className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
        >
          Logout
        </button>
      )}
    </div>
  );
};
