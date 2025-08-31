import React, { useState } from "react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onApiKeyLogin: (apiKey: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

type AuthMode = "choose" | "login" | "apikey";

/**
 * Modal component for user authentication - handles both email/password login and API key authentication
 */
export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onApiKeyLogin,
  isLoading,
  error,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>("choose");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    apiKey: "",
  });

  // Reset form and mode when modal closes/opens
  React.useEffect(() => {
    if (isOpen) {
      setAuthMode("choose");
      setFormData({ email: "", password: "", apiKey: "" });
    }
  }, [isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password) return;

    try {
      await onLogin(formData.email, formData.password);
      onClose();
    } catch (error) {
      // Error is handled by the parent component
      console.error("Login failed:", error);
    }
  };

  const handleApiKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.apiKey) return;

    try {
      await onApiKeyLogin(formData.apiKey);
      onClose();
    } catch (error) {
      // Error is handled by the parent component
      console.error("API key login failed:", error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
        {authMode === "choose" && (
          <>
            <h2 className="text-xl font-bold mb-4">
              Choose Authentication Method
            </h2>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                disabled={isLoading}
                className="w-full px-4 py-3 text-white bg-indigo-600 rounded-md hover:bg-indigo-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Login with Email/Password
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("apikey")}
                disabled={isLoading}
                className="w-full px-4 py-3 text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Use API Key
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="w-full px-4 py-2 text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
            </div>
          </>
        )}

        {authMode === "login" && (
          <>
            <h2 className="text-xl font-bold mb-4">Login to API</h2>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            <form onSubmit={handleEmailPasswordSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-gray-700"
                >
                  Email:
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:bg-gray-100"
                />
              </div>
              <div className="mb-4">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  Password:
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:bg-gray-100"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setAuthMode("choose")}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !formData.email || !formData.password}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? "Logging in..." : "Login"}
                </button>
              </div>
            </form>
          </>
        )}

        {authMode === "apikey" && (
          <>
            <h2 className="text-xl font-bold mb-4">Enter API Key</h2>
            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}
            <form onSubmit={handleApiKeySubmit}>
              <div className="mb-4">
                <label
                  htmlFor="apiKey"
                  className="block text-sm font-medium text-gray-700"
                >
                  API Key:
                </label>
                <input
                  type="password"
                  id="apiKey"
                  name="apiKey"
                  value={formData.apiKey}
                  onChange={handleInputChange}
                  required
                  disabled={isLoading}
                  placeholder="Enter your API key"
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:bg-gray-100"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Your API key will be stored locally and used for
                  authentication.
                </p>
              </div>
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setAuthMode("choose")}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isLoading || !formData.apiKey}
                  className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? "Validating..." : "Save"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
