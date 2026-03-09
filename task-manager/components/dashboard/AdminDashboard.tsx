/**
 * @file components/dashboard/AdminDashboard.tsx
 * @description Administrative interface for system-wide user and task management.
 * Includes data debouncing for search and paginated tables for performance.
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

/**
 * Custom Hook: useDebounce
 * Delays the update of a value until the user stops typing for a specific duration.
 * Prevents excessive API calls during search.
 */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "teacher" | "student";
  created_at: string;
}

interface Task {
  id: number;
  task_name: string;
  description: string;
  created_at: string;
  deadline: string;
  creator: { name: string; role: string };
  assignments: { student: { name: string } }[];
}

/**
 * AdminDashboard Component
 * Provides views for global metrics, user auditing, and task oversight.
 */
export default function AdminDashboard() {
  // Navigation State
  const [view, setView] = useState<"overview" | "users" | "tasks">("overview");
  const [stats, setStats] = useState({ users: 0, tasks: 0 });
  const [loading, setLoading] = useState(false);

  // User Management State (Pagination & Search)
  const [users, setUsers] = useState<User[]>([]);
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Task Management State (Pagination & Search)
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskPage, setTaskPage] = useState(1);
  const [taskTotalPages, setTaskTotalPages] = useState(1);
  const [taskSearch, setTaskSearch] = useState("");

  // Debounced terms to limit API pressure
  const debouncedUserSearch = useDebounce(userSearch, 500);
  const debouncedTaskSearch = useDebounce(taskSearch, 500);

  // User Creation/Editing State
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [userFormData, setUserFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "teacher" as "admin" | "teacher" | "student",
  });

  /**
   * Fetches high-level system metrics.
   */
  const fetchStats = async () => {
    try {
      const [u, t] = await Promise.all([
        api.get("/users?limit=1"),
        api.get("/tasks?limit=1"),
      ]);
      setStats({ users: u.meta.total, tasks: t.meta.total });
    } catch (err) {
      console.error("[AdminDashboard] Stats error:", err);
    }
  };

  /**
   * Fetches a paginated and filtered list of users.
   */
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: userPage.toString(),
        limit: "8",
        search: debouncedUserSearch,
        ...(roleFilter && { role: roleFilter }),
      });
      const data = await api.get(`/users?${q.toString()}`);
      setUsers(data.data);
      setUserTotalPages(data.meta.lastPage);
    } catch (err) {
      console.error("[AdminDashboard] User fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [userPage, debouncedUserSearch, roleFilter]);

  /**
   * Fetches a paginated and filtered list of all tasks in the system.
   */
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page: taskPage.toString(),
        limit: "8",
        search: debouncedTaskSearch,
      });
      const data = await api.get(`/tasks?${q.toString()}`);
      setTasks(data.data);
      setTaskTotalPages(data.meta.lastPage);
    } catch (err) {
      console.error("[AdminDashboard] Task fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [taskPage, debouncedTaskSearch]);

  // Effect to load data based on current view
  useEffect(() => {
    if (view === "overview") fetchStats();
    if (view === "users") fetchUsers();
    if (view === "tasks") fetchTasks();
  }, [view, fetchUsers, fetchTasks]);

  /**
   * Permanently deletes a user from the system.
   * @param {number} id - User ID.
   */
  const handleUserDelete = async (id: number) => {
    if (!confirm("Delete this user permanently?")) return;
    try {
      await api.delete(`/users/${id}`);
      fetchUsers();
      fetchStats();
    } catch (err) {
      alert("Failed to delete user");
    }
  };

  /**
   * Admin override to delete any task.
   * @param {number} id - Task ID.
   */
  const handleTaskDelete = async (id: number) => {
    if (!confirm("Delete this task permanently?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      fetchTasks();
      fetchStats();
    } catch (err) {
      alert("Failed to delete task");
    }
  };

  /**
   * Submits user data for creation or update.
   */
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, userFormData);
      } else {
        await api.post("/users", userFormData);
      }
      setShowUserModal(false);
      setEditingUser(null);
      setUserFormData({ name: "", email: "", password: "", role: "teacher" });
      fetchUsers();
      fetchStats();
    } catch (err: any) {
      alert(err.message || "Failed to save user");
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 min-h-[600px]">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 flex-shrink-0">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-4 sticky top-24">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-4">
            Admin Dashboard
          </p>
          <nav className="space-y-2">
            <button
              onClick={() => setView("overview")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-black text-sm ${view === "overview" ? "bg-indigo-600 text-white" : "text-gray-700 hover:bg-gray-50"}`}
            >
              <span>📊</span> Overview
            </button>
            <button
              onClick={() => setView("users")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-black text-sm ${view === "users" ? "bg-indigo-600 text-white" : "text-gray-700 hover:bg-gray-50"}`}
            >
              <span>👥</span> Users
            </button>
            <button
              onClick={() => setView("tasks")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-black text-sm ${view === "tasks" ? "bg-indigo-600 text-white" : "text-gray-700 hover:bg-gray-50"}`}
            >
              <span>📋</span> Tasks
            </button>
          </nav>
        </div>
      </aside>

      <div className="flex-grow space-y-8">
        {/* Overview View: Key Metrics Cards */}
        {view === "overview" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-white p-10 rounded-3xl border border-gray-200 shadow-sm">
              <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">
                Total Registered Users
              </p>
              <p className="text-6xl font-black text-gray-900 mb-2">
                {stats.users}
              </p>
              <button
                onClick={() => setView("users")}
                className="text-indigo-600 font-black text-sm hover:underline"
              >
                Manage Users →
              </button>
            </div>
            <div className="bg-white p-10 rounded-3xl border border-gray-200 shadow-sm">
              <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">
                Global Tasks Created
              </p>
              <p className="text-6xl font-black text-gray-900 mb-2">
                {stats.tasks}
              </p>
              <button
                onClick={() => setView("tasks")}
                className="text-emerald-600 font-black text-sm hover:underline"
              >
                View All Tasks →
              </button>
            </div>
          </div>
        )}

        {/* User Audit View: Table with search and filters */}
        {view === "users" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
              <input
                type="text"
                placeholder="Search users..."
                className="flex-grow bg-gray-50 border border-gray-100 rounded-2xl px-6 py-3 text-gray-900 font-bold outline-none"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
              />
              <div className="flex gap-3">
                <select
                  className="bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-gray-900 font-black text-sm outline-none cursor-pointer"
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setUserPage(1);
                  }}
                >
                  <option value="">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="teacher">Teacher</option>
                  <option value="student">Student</option>
                </select>
                <button
                  onClick={() => {
                    setEditingUser(null);
                    setUserFormData({
                      name: "",
                      email: "",
                      password: "",
                      role: "teacher",
                    });
                    setShowUserModal(true);
                  }}
                  className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black text-sm shadow-lg hover:bg-indigo-700"
                >
                  + Create Teacher
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-8 py-5 text-xs font-black text-gray-900 uppercase tracking-widest">
                      Identity
                    </th>
                    <th className="px-8 py-5 text-xs font-black text-gray-900 uppercase tracking-widest text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={2}
                        className="px-8 py-20 text-center text-gray-900 font-black text-lg"
                      >
                        Loading database...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td
                        colSpan={2}
                        className="px-8 py-20 text-center text-gray-400 font-bold"
                      >
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-8 py-5">
                          <p className="font-black text-gray-900 text-lg leading-none mb-1">
                            {u.name}{" "}
                            <span className="text-[9px] bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md uppercase align-middle ml-2">
                              {u.role}
                            </span>
                          </p>
                          <p className="text-sm text-gray-500 font-bold">
                            {u.email}
                          </p>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingUser(u);
                                setUserFormData({
                                  name: u.name,
                                  email: u.email,
                                  password: "",
                                  role: u.role,
                                });
                                setShowUserModal(true);
                              }}
                              className="px-3 py-1.5 bg-gray-100 text-gray-900 rounded-xl font-black text-[10px] uppercase hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleUserDelete(u.id)}
                              className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase hover:bg-red-600 hover:text-white transition-all shadow-sm"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {/* Pagination Controls */}
              <div className="bg-gray-50 px-8 py-4 flex items-center justify-between border-t border-gray-200">
                <p className="text-sm font-black text-gray-500">
                  Page {userPage} of {userTotalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={userPage === 1}
                    onClick={() => setUserPage((p) => p - 1)}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-xl text-xs text-gray-900 font-black disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <button
                    disabled={userPage === userTotalPages}
                    onClick={() => setUserPage((p) => p + 1)}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-xl text-xs text-gray-900 font-black disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Global Task Oversight View */}
        {view === "tasks" && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="bg-white p-6 rounded-3xl border border-gray-200 shadow-sm">
              <input
                type="text"
                placeholder="Search global tasks..."
                className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-6 py-3 text-gray-900 font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
                value={taskSearch}
                onChange={(e) => {
                  setTaskSearch(e.target.value);
                  setTaskPage(1);
                }}
              />
            </div>
            <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-8 py-5 text-xs font-black text-gray-900 uppercase tracking-widest">
                      Task Details
                    </th>
                    <th className="px-8 py-5 text-xs font-black text-gray-900 uppercase tracking-widest text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={2}
                        className="px-8 py-20 text-center text-gray-900 font-black"
                      >
                        Scanning tasks...
                      </td>
                    </tr>
                  ) : tasks.length === 0 ? (
                    <tr>
                      <td
                        colSpan={2}
                        className="px-8 py-20 text-center text-gray-400 font-bold"
                      >
                        No tasks found.
                      </td>
                    </tr>
                  ) : (
                    tasks.map((t) => (
                      <tr
                        key={t.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-8 py-5">
                          <p className="font-black text-gray-900 text-lg mb-1">
                            {t.task_name}
                          </p>
                          <p className="text-sm text-gray-500 font-bold line-clamp-1">
                            {t.description || "No description"}
                          </p>
                          <p className="text-[9px] font-black text-indigo-600 uppercase mt-1">
                            BY {t.creator.name} • {t.assignments.length}{" "}
                            ASSIGNED
                          </p>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <button
                            onClick={() => handleTaskDelete(t.id)}
                            className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase hover:bg-red-600 hover:text-white transition-all shadow-sm"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div className="bg-gray-50 px-8 py-4 flex items-center justify-between border-t border-gray-200">
                <p className="text-sm font-black text-gray-500">
                  Page {taskPage} of {taskTotalPages}
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={taskPage === 1}
                    onClick={() => setTaskPage((p) => p - 1)}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 font-black disabled:opacity-30"
                  >
                    Prev
                  </button>
                  <button
                    disabled={taskPage === taskTotalPages}
                    onClick={() => setTaskPage((p) => p + 1)}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 font-black disabled:opacity-30"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User Management Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-10 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {editingUser ? "Update User" : "Add Teacher"}
              </h3>
              <button
                onClick={() => {
                  setShowUserModal(false);
                  setEditingUser(null);
                }}
                className="text-gray-400 hover:text-gray-900 text-4xl font-light"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleUserSubmit} className="p-10 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={userFormData.name}
                  onChange={(e) =>
                    setUserFormData({ ...userFormData, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Email Address
                </label>
                <input
                  required
                  type="email"
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={userFormData.email}
                  onChange={(e) =>
                    setUserFormData({ ...userFormData, email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  {editingUser ? "New Password (optional)" : "Secure Password"}
                </label>
                <input
                  required={!editingUser}
                  type="password"
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={userFormData.password}
                  onChange={(e) =>
                    setUserFormData({
                      ...userFormData,
                      password: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Assign Role
                </label>
                <select
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-black outline-none appearance-none"
                  value={userFormData.role}
                  onChange={(e) =>
                    setUserFormData({
                      ...userFormData,
                      role: e.target.value as any,
                    })
                  }
                >
                  <option value="teacher">Teacher (Default)</option>
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="pt-6 flex gap-4">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="flex-1 bg-gray-100 text-gray-700 py-4 rounded-2xl font-black hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-black hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  {editingUser ? "Save Changes" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
