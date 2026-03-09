/**
 * @file page.tsx
 * @description Landing page for the Task Manager application.
 * Features a hero section with role-based entry points and an overview of platform features.
 */

import Header from "../components/Header";
import Link from "next/link";

/**
 * Landing Page Component
 * @returns {JSX.Element} The rendered landing page with hero and features sections.
 */
export default function Page() {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Shared navigation header */}
      <Header />

      <main className="flex-grow pt-16">
        {/* 
          Hero Section: 
          Introduces the value proposition and primary Call-To-Actions (CTAs).
        */}
        <div className="relative overflow-hidden bg-gradient-to-b from-indigo-50 to-white">
          <div className="max-w-7xl mx-auto py-24 px-4 sm:px-6 lg:px-8">
            <div className="text-center relative z-10">
              <span className="inline-block py-1 px-3 rounded-full bg-indigo-100 text-indigo-700 text-sm font-bold tracking-wide uppercase mb-6">
                Next-Gen EdTech Solution
              </span>
              <h1 className="text-5xl font-extrabold text-gray-900 sm:text-6xl md:text-7xl tracking-tight">
                EdTech Learning <br />
                <span className="text-indigo-600">Task Manager</span>
              </h1>
              <p className="mt-8 max-w-3xl mx-auto text-xl text-gray-600 leading-relaxed">
                A specialized platform designed for educational environments.
                Manage tasks with strict{" "}
                <strong>Role-Based Access Control</strong> for Students and
                Teachers.
              </p>
              <div className="mt-12 flex flex-col sm:flex-row justify-center items-center gap-4">
                <Link
                  href="/signup"
                  className="w-full sm:w-auto bg-indigo-600 text-white hover:bg-indigo-700 px-10 py-4 rounded-2xl text-lg font-bold shadow-xl shadow-indigo-200 transition-all hover:scale-105"
                >
                  Join as Student
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto bg-white text-gray-900 border-2 border-gray-100 hover:border-indigo-100 px-10 py-4 rounded-2xl text-lg font-bold transition-all"
                >
                  Log In
                </Link>
              </div>
            </div>
          </div>

          {/* Decorative Background Elements */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
            <div className="absolute top-1/4 -left-12 w-64 h-64 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
            <div className="absolute top-1/3 -right-12 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20"></div>
          </div>
        </div>

        {/* 
          Features Section: 
          Detailing specific platform capabilities like RBAC and Task Lifecycle.
        */}
        <section id="features" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-20">
              <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
                Powerful Features for Modern Classrooms
              </h2>
              <div className="mt-4 w-20 h-1.5 bg-indigo-600 mx-auto rounded-full"></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* Feature: Role-Based Access */}
              <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-indigo-200 transition-colors group">
                <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-indigo-100 group-hover:scale-110 transition-transform">
                  <span className="text-white text-2xl">🔑</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Role-Based Access
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Clearly distinguished permissions. Students focus on their
                  assignments, while Teachers manage the learning path.
                </p>
              </div>

              {/* Feature: Teacher Oversight */}
              <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-indigo-200 transition-colors group">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                  <span className="text-2xl">🧑‍🏫</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Teacher Oversight
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Teachers can seamlessly view all tasks created by their
                  assigned students, providing guidance and tracking progress.
                </p>
              </div>

              {/* Feature: Smart Filtering */}
              <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-indigo-200 transition-colors group">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                  <span className="text-2xl">📅</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Smart Filtering
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Never miss a deadline. Instant views for tasks &quot;Due This
                  Week&quot; and &quot;Overdue&quot; help everyone stay on
                  track.
                </p>
              </div>

              {/* Feature: Secure Ownership */}
              <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-indigo-200 transition-colors group">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                  <span className="text-2xl">🛡️</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Secure Ownership
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Strict modification rules. Only the creator can update or
                  delete a task, ensuring data integrity and accountability.
                </p>
              </div>

              {/* Feature: Full CRUD */}
              <div className="p-8 bg-gray-50 rounded-3xl border border-gray-100 hover:border-indigo-200 transition-colors group">
                <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform">
                  <span className="text-2xl">⚡</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  Full CRUD Lifecycle
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  Comprehensive task management from creation to completion,
                  tailored for the unique needs of educational workflows.
                </p>
              </div>

              {/* Final CTA Card */}
              <div className="p-8 bg-indigo-600 rounded-3xl shadow-xl shadow-indigo-100 flex flex-col justify-center text-center group">
                <h3 className="text-2xl font-bold text-white mb-4 italic">
                  Ready to learn?
                </h3>
                <Link
                  href="/signup"
                  className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-gray-50 transition-colors"
                >
                  Create Account Now
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Primary Footer */}
      <footer className="bg-gray-50 border-t border-gray-100 py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-2xl font-bold text-indigo-600 mb-4">
            EdTech Task Manager
          </div>
          <p className="text-gray-500 text-sm mb-8">
            Empowering students and teachers with structured task management.
          </p>
          <div className="flex justify-center space-x-6 text-gray-400 text-sm">
            <Link href="#" className="hover:text-indigo-600">
              Privacy Policy
            </Link>
            <Link href="#" className="hover:text-indigo-600">
              Terms of Service
            </Link>
            <Link href="#" className="hover:text-indigo-600">
              Support
            </Link>
          </div>
          <p className="mt-8 text-gray-400 text-xs">
            &copy; 2026 EdTech Learning Task Manager. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
