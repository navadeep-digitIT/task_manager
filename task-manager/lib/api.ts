/**
 * @file lib/api.ts
 * @description Centralized API utility for handling HTTP requests.
 * Automatically manages 'unauthorized' events and cookie-based credentials.
 */

const API_URL = process.env.NEXT_PUBLIC_Backend_URL;

/**
 * Global flag to prevent multiple simultaneous refresh attempts.
 */
let isRefreshing = false;

/**
 * Base request handler with error normalization and automatic token refreshing.
 * @param {string} endpoint - API endpoint (appended to BASE_URL).
 * @param {RequestInit} options - Standard fetch options.
 * @returns {Promise<any>} Parsed JSON response.
 */
async function request(endpoint: string, options: RequestInit = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      credentials: "include", // Essential for cross-origin cookie support
    });

    // Handle 401 Unauthorized: Attempt to refresh tokens
    if (
      response.status === 401 &&
      !endpoint.includes("/auth/refresh") &&
      !isRefreshing
    ) {
      isRefreshing = true;
      try {
        const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });

        if (refreshResponse.ok) {
          isRefreshing = false;
          // Retry original request after successful refresh
          return request(endpoint, options);
        }
      } catch (refreshErr) {
        console.error("[API] Token refresh failed:", refreshErr);
      } finally {
        isRefreshing = false;
      }

      // If refresh fails or is ignored, notify the app to logout
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("unauthorized"));
      }
    }

    // Handle other non-success responses
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error: ${response.status}`);
    }

    // Handle 204 No Content or empty responses
    if (
      response.status === 204 ||
      response.headers.get("content-length") === "0"
    ) {
      return null;
    }

    return await response.json();
  } catch (err) {
    throw err;
  }
}

/**
 * API Export Object
 * Standardized methods for GET, POST, PUT, DELETE.
 */
export const api = {
  get: (endpoint: string, options?: RequestInit) =>
    request(endpoint, { ...options, method: "GET" }),

  post: (endpoint: string, data?: any, options?: RequestInit) =>
    request(endpoint, {
      ...options,
      method: "POST",
      body: data ? JSON.stringify(data) : undefined,
    }),

  put: (endpoint: string, data?: any, options?: RequestInit) =>
    request(endpoint, {
      ...options,
      method: "PUT",
      body: data ? JSON.stringify(data) : undefined,
    }),

  delete: (endpoint: string, options?: RequestInit) =>
    request(endpoint, { ...options, method: "DELETE" }),
};
