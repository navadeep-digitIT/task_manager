/**
 * @file login/admin/page.tsx
 * @description Secure login portal specifically for system administrators.
 * Restricts access to non-admin roles to maintain system integrity.
 */

"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { api } from "@/lib/api";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, LoginInput } from "@/lib/validation";

/**
 * AdminLoginPage Component
 * Provides authentication for administrative accounts only.
 */
export default function AdminLoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  /**
   * Handles the admin login process.
   * @param {LoginInput} data - Form data.
   */
  const onSubmit = async (data: LoginInput) => {
    setError("");
    setLoading(true);

    try {
      // Execute login request
      const response = await api.post("/auth/login", {
        email: data.email,
        password: data.password,
      });

      // Role Verification: Ensure only admins proceed
      if (response.user.role !== "admin") {
        setError("Access denied. Admin credentials required.");
        return;
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <div className="flex-grow flex items-center justify-center px-4 pt-20 pb-12">
        <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-3xl shadow-xl shadow-gray-200 border border-gray-100">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
              Admin Login
            </h2>
            <p className="mt-2 text-sm text-gray-600 font-medium">
              System Administrator Access
            </p>
          </div>

          {/* Alert Display for Validation/API Errors */}
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium border border-red-100 animate-in shake">
              {error}
            </div>
          )}

          <form className="mt-8 space-y-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="rounded-md space-y-4">
              <div>
                <label htmlFor="email-address" className="block text-sm font-medium text-gray-700 mb-1">
                  Email address
                </label>
                <input
                  id="email-address"
                  {...register("email")}
                  type="email"
                  className={`appearance-none rounded-xl relative block w-full px-4 py-3 border ${
                    errors.email ? "border-red-500" : "border-gray-200"
                  } placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all`}
                  placeholder="admin@example.com"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
                )}
              </div>
              <div>
                <label htmlFor="password" title="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  id="password"
                  {...register("password")}
                  type="password"
                  className={`appearance-none rounded-xl relative block w-full px-4 py-3 border ${
                    errors.password ? "border-red-500" : "border-gray-200"
                  } placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all`}
                  placeholder="••••••••"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
                )}
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-indigo-600 hover:bg-indigo-700 transition-all shadow-lg disabled:opacity-50"
              >
                {loading ? "Authenticating..." : "Admin Log in"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
