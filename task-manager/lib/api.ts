/**
 * @file lib/api.ts
 * @description Centralized API utility for handling HTTP requests.
 * Automatically manages 'unauthorized' events and cookie-based credentials.
 */

const API_URL = process.env.NEXT_PUBLIC_Backend_URL;

/**
 * Base request handler with error normalization.
 * @param {string} endpoint - API endpoint (appended to BASE_URL).
 * @param {RequestInit} options - Standard fetch options.
 * @returns {Promise<any>} Parsed JSON response.
 * @throws {Error} normalized API or Network error.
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

    // Handle non-success responses
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      
      // Global Auth Observer: Notify app when session expires
      if (response.status === 401) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("unauthorized"));
        }
      }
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
