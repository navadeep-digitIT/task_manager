/**
 * @file components/Header.tsx
 * @description Shared navigation header. 
 * Provides dynamic links and user profile display based on current authentication state.
 */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Header Component
 * Observes the 'user' cookie to update the UI on navigation changes.
 */
export default function Header() {
  const [user, setUser] = useState<any>(null);
  const pathname = usePathname();

  useEffect(() => {
    /**
     * Helper to read raw cookie values.
     */
    const getCookie = (name: string) => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) {
        const cookieValue = parts.pop()?.split(";").shift();
        return cookieValue ? decodeURIComponent(cookieValue) : null;
      }
      return null;
    };

    // Parse user data from session cookie
    const userCookie = getCookie("user");
    if (userCookie) {
      try {
        setUser(JSON.parse(userCookie));
      } catch (err) {
        setUser(null);
      }
    } else {
      setUser(null);
    }
  }, [pathname]); // Re-run check on every internal navigation

  return (
    <header className="fixed top-0 left-0 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex-shrink-0 flex items-center">
            <Link
              href="/"
              className="text-2xl font-bold text-indigo-600 tracking-tight"
            >
              Task Manager
            </Link>
          </div>
          <div className="flex items-center space-x-4">
            {user ? (
              /* Authenticated View */
              <>
                <Link
                  href="/dashboard"
                  className="text-gray-700 hover:text-indigo-600 px-3 py-2 text-sm font-semibold transition-colors"
                >
                  Dashboard
                </Link>
                {/* User Avatar Circle */}
                <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs uppercase shadow-sm">
                  {user.name.charAt(0)}
                </div>
              </>
            ) : (
              /* Public/Guest View */
              <>
                <Link
                  href="/login"
                  className="text-gray-700 hover:text-indigo-600 px-3 py-2 text-sm font-medium transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="bg-indigo-600 text-white hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm font-semibold shadow-sm transition-all hover:shadow-md"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
