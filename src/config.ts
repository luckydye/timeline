// API Configuration for Payload CMS
export const API_CONFIG = {
  // Base API URL - update this to match your Payload CMS instance
  BASE_URL: "https://api.luckydye.de",

  // API endpoints
  ENDPOINTS: {
    // Authentication endpoints
    LOGIN: "/api/users/login",
    LOGOUT: "/api/users/logout",
    ME: "/api/users/me",
    REFRESH: "/api/users/refresh-token",

    // Data endpoints
    ROUTES: "/api/routes",
    LOCATIONS: "/api/locations",
    PLACES: "/api/places",
  },

  // Request configuration
  REQUEST: {
    HEADERS: {
      "Content-Type": "application/json",
    },
    TIMEOUT: 30000, // 30 seconds
  },

  // Storage configuration
  STORAGE: {
    TOKEN_KEY: "payloadcms_token",
    USER_KEY: "payloadcms_user",
  },

  // UI configuration
  UI: {
    ERROR_DISPLAY_TIME: 5000, // 5 seconds
    LOADING_DELAY: 500, // 0.5 seconds
  },
};

// Helper function to build full API URLs
export function getApiUrl(endpoint: string): string {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
}

// Helper function to get headers with authorization
export function getAuthHeaders(token: string): Record<string, string> {
  return {
    ...API_CONFIG.REQUEST.HEADERS,
    Authorization: `Bearer ${token}`,
  };
}

// Token validation helper
export function isValidJWT(token: string): boolean {
  if (!token || typeof token !== "string") return false;

  // Check if it's a JWT (starts with eyJ and has 3 parts separated by dots)
  if (token.startsWith("eyJ")) {
    const parts = token.split(".");
    return parts.length === 3;
  }

  // For API keys, just check if it's a non-empty string
  return token.length > 0;
}

// Environment detection
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}

// Debug logging helper
export function debugLog(...args: any[]): void {
  if (isDevelopment()) {
    console.log("[Location History Debug]", ...args);
  }
}
