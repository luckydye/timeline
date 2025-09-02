import { useState, useEffect, useCallback, useRef } from "react";
import { API_CONFIG, getApiUrl, getAuthHeaders } from "../config";

export interface User {
  email?: string;
  name?: string;
  image?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

export interface AuthMethods {
  authenticate: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithApiKey: (apiKey: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

export const useAuth = (): AuthState & AuthMethods => {
  const [state, setState] = useState<AuthState>({
    isAuthenticated: false,
    token: null,
    user: null,
    isLoading: true, // Start with loading true to prevent flash
    error: null,
  });

  // Track verification to prevent concurrent calls
  const verificationInProgress = useRef<boolean>(false);

  // Verify if a token is still valid
  const verifyToken = useCallback(async (token: string): Promise<boolean> => {
    // Prevent concurrent verification calls
    if (verificationInProgress.current) {
      return false;
    }

    verificationInProgress.current = true;
    try {
      // Handle different token formats (JWT vs API Key)
      const isJWT = token.startsWith("eyJ");
      const endpoint = isJWT
        ? getApiUrl(API_CONFIG.ENDPOINTS.ME)
        : getApiUrl(API_CONFIG.ENDPOINTS.ROUTES);

      // Add timeout to prevent hanging on slow networks
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(endpoint, {
        headers: getAuthHeaders(token),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        let userData: User = { email: "API Key User" };

        if (isJWT) {
          const data = await response.json();
          userData = data.user || data;
        }

        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          user: userData,
          token,
          error: null,
          isLoading: false,
        }));

        return true;
      }

      // Invalid token, clear it and set loading to false
      localStorage.removeItem(API_CONFIG.STORAGE.TOKEN_KEY);
      setState((prev) => ({ ...prev, isLoading: false }));
      return false;
    } catch (error) {
      console.error("Token verification failed:", error);
      // Clear invalid token and set loading to false
      localStorage.removeItem(API_CONFIG.STORAGE.TOKEN_KEY);
      setState((prev) => ({ ...prev, isLoading: false }));
      return false;
    } finally {
      verificationInProgress.current = false;
    }
  }, []);

  // Login with email and password
  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        const response = await fetch(getApiUrl(API_CONFIG.ENDPOINTS.LOGIN), {
          method: "POST",
          headers: API_CONFIG.REQUEST.HEADERS,
          body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Login failed");
        }

        const data = await response.json();
        const token = data.token;

        // Store the token
        localStorage.setItem(API_CONFIG.STORAGE.TOKEN_KEY, token);

        setState((prev) => ({
          ...prev,
          isAuthenticated: true,
          token,
          user: data.user || data,
          isLoading: false,
          error: null,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : "Login failed",
        }));
        throw error;
      }
    },
    [],
  );

  // Login with API key
  const loginWithApiKey = useCallback(
    async (apiKey: string): Promise<void> => {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        // Verify the API key works
        const isValid = await verifyToken(apiKey);

        if (!isValid) {
          throw new Error("Invalid API key");
        }

        // Store the API key
        localStorage.setItem(API_CONFIG.STORAGE.TOKEN_KEY, apiKey);

        setState((prev) => ({
          ...prev,
          isLoading: false,
        }));
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error:
            error instanceof Error
              ? error.message
              : "API key validation failed",
        }));
        throw error;
      }
    },
    [verifyToken],
  );

  // Authenticate with stored token or prompt for credentials
  const authenticate = useCallback(async (): Promise<void> => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // Check if we have a stored token
      const storedToken = localStorage.getItem(API_CONFIG.STORAGE.TOKEN_KEY);

      if (storedToken) {
        const isValid = await verifyToken(storedToken);

        if (isValid) {
          setState((prev) => ({ ...prev, isLoading: false }));
          return;
        }
      }

      // No valid token found, user needs to authenticate manually
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: null,
      }));
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Authentication failed",
      }));
    }
  }, [verifyToken]);

  // Logout
  const logout = useCallback(() => {
    const currentToken = state.token;

    // Only call logout endpoint for JWT tokens (not API keys)
    if (currentToken?.startsWith("eyJ")) {
      fetch(getApiUrl(API_CONFIG.ENDPOINTS.LOGOUT), {
        method: "POST",
        headers: getAuthHeaders(currentToken),
      }).catch(console.warn); // Ignore errors on logout
    }

    // Clear local storage and state
    localStorage.removeItem(API_CONFIG.STORAGE.TOKEN_KEY);
    setState({
      isAuthenticated: false,
      token: null,
      user: null,
      isLoading: false,
      error: null,
    });
  }, [state.token]);

  // Clear error
  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  // Initialize authentication on mount - only verify existing token, don't trigger full auth flow
  useEffect(() => {
    const storedToken = localStorage.getItem(API_CONFIG.STORAGE.TOKEN_KEY);
    if (storedToken) {
      verifyToken(storedToken);
    } else {
      // No stored token, set loading to false
      setState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [verifyToken]);

  return {
    ...state,
    authenticate,
    login,
    loginWithApiKey,
    logout,
    clearError,
  };
};
