/**
 * @file dashboard/page.tsx
 * @description Main dashboard entry point. 
 * Handles session validation via cookies and dynamically renders the appropriate dashboard 
 * based on the authenticated user's role.
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { api } from "@/lib/api";

/**
 * Performance Improvement: Lazy loading role-specific dashboards.
 * This reduces the initial JavaScript bundle size by only loading the necessary dashboard.
 */
const AdminDashboard = dynamic(() => import("@/components/dashboard/AdminDashboard"), {
  loading: () => <div className="h-64 flex items-center justify-center text-gray-400">Loading Admin Dashboard...</div>,
  ssr: false, // Client-side specific components
});

const TeacherDashboard = dynamic(() => import("@/components/dashboard/TeacherDashboard"), {
  loading: () => <div className="h-64 flex items-center justify-center text-gray-400">Loading Teacher Dashboard...</div>,
  ssr: false,
});

const StudentDashboard = dynamic(() => import("@/components/dashboard/StudentDashboard"), {
  loading: () => <div className="h-64 flex items-center justify-center text-gray-400">Loading Student Dashboard...</div>,
  ssr: false,
});

/**
 * User Interface definition for typed session data.
 */
interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "teacher" | "student";
}

/**
 * DashboardPage Component
 * Orchestrates the user experience after authentication.
 */
export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    /**
     * Helper to retrieve and parse a specific cookie by name.
     * @param {string} name - Name of the cookie.
     * @returns {any | null} Parsed JSON content or null.
     */
    const getCookie = (name: string) => {
      try {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) {
          const cookieValue = parts.pop()?.split(";").shift();
          if (!cookieValue) return null;
          return JSON.parse(decodeURIComponent(cookieValue));
        }
      } catch (err) {
        console.error(`Error parsing cookie ${name}:`, err);
      }
      return null;
    };

    /**
     * Resets session and redirects to login on unauthorized access.
     */
    const handleUnauthorized = () => {
      document.cookie = "user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      router.push("/login");
    };

    // Listen for custom 401 events from the API utility
    window.addEventListener("unauthorized", handleUnauthorized);

    // Initial session validation
    const userObj = getCookie("user");
    if (userObj && userObj.role) {
      setUser(userObj);
      setLoading(false);
    } else {
      console.log("[Dashboard] No valid session cookie, redirecting to login.");
      router.push("/login");
    }

    return () => window.removeEventListener("unauthorized", handleUnauthorized);
  }, [router]);

  /**
   * Performs logout by notifying the backend and clearing local cookies.
   */
  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      // Ensure session is cleared even if network call fails
      document.cookie = "user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      router.push("/");
    }
  };

  // Loading state prevents layout shift or flashing unauthorized content
  if (loading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 font-black text-xl animate-pulse uppercase tracking-widest">
            Initializing Session...
          </p>
          <p className="text-gray-300 text-xs mt-2 font-bold">
            Verifying credentials and loading environment
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
      {/* Dashboard Header: Contextual user info and logout */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center">
              <Link
                href="/"
                className="text-2xl font-black text-indigo-600 tracking-tighter"
              >
                TASK<span className="text-gray-900">MANAGER</span>
              </Link>
            </div>
            <div className="flex items-center space-x-6">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-black text-gray-900 leading-none mb-1">
                  {user.name}
                </span>
                <span
                  className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${
                    user.role === "admin"
                      ? "bg-purple-100 text-purple-700"
                      : user.role === "teacher"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="bg-gray-900 text-white hover:bg-black px-6 py-2.5 rounded-xl text-xs font-black transition-all active:scale-95 uppercase tracking-widest shadow-lg shadow-gray-200"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Role-Based Rendering Logic */}
      <main className="flex-grow p-6 md:p-12">
        <div className="max-w-7xl mx-auto">
          {user.role === "admin" && <AdminDashboard />}
          {user.role === "teacher" && <TeacherDashboard />}
          {user.role === "student" && <StudentDashboard />}
        </div>
      </main>

      <footer className="bg-white border-t border-gray-100 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-xl font-black text-indigo-600 mb-2 tracking-tighter">
            EdTech Task Manager
          </div>
          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mb-6">
            Empowering Modern Education
          </p>
          <div className="flex justify-center space-x-8 text-gray-400 text-xs font-black uppercase tracking-tighter">
            <a href="#" className="hover:text-indigo-600 transition-colors">
              Privacy
            </a>
            <a href="#" className="hover:text-indigo-600 transition-colors">
              Terms
            </a>
            <a href="#" className="hover:text-indigo-600 transition-colors">
              Support
            </a>
          </div>
          <p className="mt-8 text-gray-300 text-[9px] font-bold uppercase tracking-[0.2em]">
            &copy; 2026 EDTECH LEARNING PLATFORM. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>
    </div>
  );
}
