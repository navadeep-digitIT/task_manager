/**
 * @file next.config.ts
 * @description Next.js configuration file.
 * Defines build settings, security headers, and experimental features.
 */

import type { NextConfig } from "next";

/**
 * Defines the Content Security Policy (CSP) string.
 * This restricts where resources can be loaded from to mitigate XSS and data injection.
 */
const getBackendOrigin = () => {
  const url = process.env.NEXT_PUBLIC_Backend_URL;
  if (!url) return "";
  try {
    const { origin } = new URL(url);
    return origin;
  } catch {
    return "";
  }
};

const backendOrigin = getBackendOrigin();
const cspHeader = `
    default-src 'self';
    script-src 'self' 'unsafe-eval' 'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' blob: data:;
    font-src 'self';
    object-src 'none';
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    connect-src 'self' ${backendOrigin};
    upgrade-insecure-requests;
`
  .replace(/\n/g, "")
  .replace(/\s{2,}/g, " ")
  .trim();

const nextConfig: NextConfig = {
  /**
   * Custom HTTP headers for improved security.
   */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: cspHeader,
          },
          {
            key: "X-Frame-Options",
            value: "DENY", // Prevents clickjacking
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff", // Prevents MIME type sniffing
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()", // Disables access to sensitive hardware by default
          },
        ],
      },
    ];
  },
};

export default nextConfig;
