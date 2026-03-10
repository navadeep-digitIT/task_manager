/**
 * @file middleware.ts
 * @description Next.js middleware for route protection and JWT verification.
 * Intercepts requests to secure routes and validates session integrity.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware logic for session validation.
 * @param {NextRequest} request - Incoming request object.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Define protected and public routes
  const isProtectedRoute = pathname.startsWith("/dashboard");
  const isPublicAuthRoute = ["/login", "/signup", "/login/admin"].includes(pathname);

  // Retrieve 'user' cookie for initial presence check
  const userCookie = request.cookies.get("user");

  // Redirect to login if accessing protected route without a user cookie
  if (isProtectedRoute && !userCookie) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // If user cookie exists, verify the actual JWT with the backend
  if (userCookie && (isProtectedRoute || isPublicAuthRoute)) {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
      
      // Perform a 'verify' check against the backend
      // Note: This works because cookies are automatically forwarded in the fetch
      const response = await fetch(`${apiUrl}/auth/verify`, {
        method: "GET",
        headers: {
          Cookie: request.headers.get("cookie") || "",
          "x-middleware-verify": "true", // Custom header to identify internal verification
        },
      });

      const isValid = response.ok;

      // Logic for Protected Routes
      if (isProtectedRoute && !isValid) {
        const response = NextResponse.redirect(new URL("/login", request.url));
        response.cookies.delete("user");
        return response;
      }

      // Logic for Public Auth Routes (Redirect authenticated users away from login/signup)
      if (isPublicAuthRoute && isValid) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      }
    } catch (error) {
      console.error("[Middleware] Verification error:", error);
      // On error, if it's a protected route, it's safer to redirect to login
      if (isProtectedRoute) {
        return NextResponse.redirect(new URL("/login", request.url));
      }
    }
  }

  return NextResponse.next();
}

/**
 * Configures the paths where the middleware should run.
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
