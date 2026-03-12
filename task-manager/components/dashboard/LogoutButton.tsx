/**
 * @file components/dashboard/LogoutButton.tsx
 * @description Interactive button for user logout.
 * Handles API call and local cookie cleanup.
 */

"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export default function LogoutButton() {
  const router = useRouter();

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

  return (
    <button
      onClick={handleLogout}
      className="bg-gray-900 text-white hover:bg-black px-6 py-2.5 rounded-xl text-xs font-black transition-all active:scale-95 uppercase tracking-widest shadow-lg shadow-gray-200"
    >
      Log out
    </button>
  );
}
