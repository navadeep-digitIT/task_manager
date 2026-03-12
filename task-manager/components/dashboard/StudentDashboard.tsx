/**
 * @file components/dashboard/StudentDashboard.tsx
 * @description Dashboard interface for students. 
 * Allows students to track assignments from teachers and manage personal tasks.
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

interface User {
  id: number;
  name: string;
  email: string;
}

interface Task {
  id: number;
  task_name: string;
  description: string;
  deadline: string;
  is_personal: boolean;
  creator: { name: string; role: string };
  assignments?: { id: number; status: string }[];
}

/**
 * StudentDashboard Component
 * Features task tracking, personal task CRUD, and teacher search/follow functionality.
 */
export default function StudentDashboard({
  initialTasks = [],
  initialTeachers = [],
}: {
  initialTasks?: Task[];
  initialTeachers?: User[];
}) {
  // Data State
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [teachers, setTeachers] = useState<User[]>(initialTeachers);
  const [loading, setLoading] = useState(initialTasks.length === 0);

  // Teacher Interaction State
  const [teacherSearch, setTeacherSearch] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  // Task Modal (Creation/Editing) State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState({
    task_name: "",
    description: "",
    deadline: "",
    is_personal: true, // Internal rule: Students can only create personal tasks
  });

  /**
   * Fetches active tasks and the list of followed teachers.
   */
  const fetchData = useCallback(async () => {
    if (tasks.length === 0) setLoading(true);
    try {
      const [tasksData, teachersData] = await Promise.all([
        api.get("/tasks/my?limit=50"),
        api.get("/users/my-teachers"),
      ]);
      setTasks(tasksData.data || []);
      setTeachers(teachersData.data || []);
    } catch (err) {
      console.error("[StudentDashboard] Data sync error:", err);
    } finally {
      setLoading(false);
    }
  }, [tasks.length]);

  useEffect(() => {
    if (initialTasks.length === 0 && initialTeachers.length === 0) {
      fetchData();
    }
  }, [fetchData, initialTasks.length, initialTeachers.length]);

  /**
   * Updates the status of an assigned task.
   */
  const handleUpdateStatus = async (assignmentId: number, status: string) => {
    try {
      await api.post(`/tasks/assignment/${assignmentId}/status`, { status });
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to update status");
    }
  };

  /**
   * Searches for teachers by name to follow them.
   */
  const handleSearchTeachers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherSearch.trim()) return;
    setSearching(true);
    try {
      const data = await api.get(
        `/users/teachers/search?search=${encodeURIComponent(teacherSearch)}`,
      );
      setSearchResults(data.data || []);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setSearching(false);
    }
  };

  /**
   * Links a student to a teacher to receive assignments.
   */
  const handleFollowTeacher = async (teacherId: number) => {
    try {
      await api.post(`/users/follow/${teacherId}`);
      setTeacherSearch("");
      setSearchResults([]);
      fetchData();
      alert("Successfully followed teacher!");
    } catch (err: any) {
      alert(err.message || "Failed to follow teacher");
    }
  };

  /**
   * Handles saving a new or modified personal task.
   */
  const handleCreateOrUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await api.put(`/tasks/${editingTask.id}`, taskForm);
      } else {
        await api.post("/tasks", taskForm);
      }
      setShowTaskModal(false);
      setEditingTask(null);
      setTaskForm({
        task_name: "",
        description: "",
        deadline: "",
        is_personal: true,
      });
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to save personal task");
    }
  };

  /**
   * Logic to calculate relative time/status for task deadlines.
   */
  const getRemainingDays = (deadline: string) => {
    if (!deadline) return "No deadline";
    const diff = new Date(deadline).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0)
      return (
        <span className="text-red-600 font-black text-[10px] uppercase tracking-widest">
          Overdue
        </span>
      );
    if (days === 0)
      return (
        <span className="text-amber-600 font-black uppercase text-[10px] tracking-widest">
          Due Today
        </span>
      );
    return (
      <span className="text-indigo-600 font-black uppercase text-[10px] tracking-widest">
        {days} days remaining
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Visual Banner */}
      <div className="bg-indigo-600 p-16 rounded-[50px] shadow-2xl shadow-indigo-200 text-center relative overflow-hidden group">
        <div className="relative z-10">
          <h2 className="text-5xl font-black text-white mb-4 tracking-tighter">
            Student Space
          </h2>
          <p className="text-indigo-100 font-bold max-w-2xl mx-auto text-xl opacity-90 leading-relaxed">
            Personalize your schedule and stay on top of assignments.
          </p>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-48 -mt-48 blur-3xl transition-transform group-hover:scale-110 duration-1000"></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main Task Feed */}
        <div className="md:col-span-2 space-y-8">
          <div className="bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">
                Active Tasks
              </h3>
              <button
                onClick={() => {
                  setEditingTask(null);
                  setTaskForm({
                    task_name: "",
                    description: "",
                    deadline: "",
                    is_personal: true,
                  });
                  setShowTaskModal(true);
                }}
                className="bg-indigo-600 text-white px-6 py-2 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
              >
                + Personal Task
              </button>
            </div>

            {loading ? (
              <p className="text-center py-10 text-gray-400 font-bold">
                Loading tasks...
              </p>
            ) : tasks.length === 0 ? (
              <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-[30px]">
                <p className="text-gray-400 font-black text-xl mb-2">
                  All caught up!
                </p>
                <p className="text-gray-300 font-bold text-sm">
                  No assignments or personal tasks found.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    className="p-6 bg-gray-50 rounded-[30px] border border-gray-100 flex flex-col sm:flex-row justify-between sm:items-center gap-4 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-3">
                        <p className="font-black text-gray-900 text-lg leading-tight">
                          {t.task_name}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${t.is_personal ? "bg-purple-100 text-purple-700" : "bg-emerald-100 text-emerald-700"}`}
                        >
                          {t.is_personal ? "Personal" : "Assigned"}
                        </span>
                        {!t.is_personal && t.assignments && t.assignments[0] && (
                          <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${t.assignments[0].status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                            {t.assignments[0].status}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-gray-500 line-clamp-1">
                        {t.description || "No description."}
                      </p>
                      <div className="pt-1">{getRemainingDays(t.deadline)}</div>
                    </div>
                    {/* Management Actions */}
                    <div className="flex items-center gap-2">
                      {!t.is_personal && t.assignments && t.assignments[0] && t.assignments[0].status !== 'completed' && (
                        <button
                          onClick={() => handleUpdateStatus(t.assignments![0].id, 'completed')}
                          className="px-4 py-2 bg-green-600 text-white rounded-xl font-black text-xs hover:bg-green-700 transition-all shadow-lg shadow-green-100"
                        >
                          Mark Complete
                        </button>
                      )}
                      {t.is_personal ? (
                        <>
                          <button
                            onClick={() => {
                              setEditingTask(t);
                              setTaskForm({
                                task_name: t.task_name,
                                description: t.description || "",
                                deadline: t.deadline
                                  ? new Date(t.deadline).toISOString().slice(0, 16)
                                  : "",
                                is_personal: true,
                              });
                              setShowTaskModal(true);
                            }}
                            className="p-2 bg-white border border-gray-200 rounded-xl font-black text-xs text-gray-900 hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm("Delete this personal task?")) {
                                try {
                                  await api.delete(`/tasks/${t.id}`);
                                  fetchData();
                                } catch (err) {
                                  alert("Failed to delete task");
                                }
                              }
                            }}
                            className="p-2 bg-white border border-red-50 rounded-xl font-black text-xs text-red-600 hover:bg-red-600 hover:text-white transition-all shadow-sm"
                          >
                            Delete
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-3 py-1 bg-white rounded-lg border border-gray-100">
                          By {t.creator.name}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar: Teacher Discovery & System Summary */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
            <h3 className="text-xl font-black text-gray-900 tracking-tight mb-6">
              Find a Teacher
            </h3>
            <form onSubmit={handleSearchTeachers} className="flex gap-2 mb-6">
              <input
                type="text"
                placeholder="Teacher name..."
                className="flex-grow bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3 text-sm text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
              />
              <button
                type="submit"
                className="bg-gray-900 text-white px-4 rounded-2xl font-black text-sm hover:bg-black transition-all"
              >
                Search
              </button>
            </form>

            {/* Teacher Search Results */}
            {searching && (
              <p className="text-xs text-gray-400 font-bold text-center mb-4">
                Searching...
              </p>
            )}

            {searchResults.length > 0 && (
              <div className="space-y-3 mb-6 bg-indigo-50 p-4 rounded-3xl border border-indigo-100 animate-in slide-in-from-top-2">
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2">
                  Available Teachers
                </p>
                {searchResults.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between bg-white p-3 rounded-2xl shadow-sm"
                  >
                    <p className="font-black text-gray-900 text-sm">{t.name}</p>
                    <button
                      onClick={() => handleFollowTeacher(t.id)}
                      className="text-[10px] font-black text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-all"
                    >
                      Follow
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">
                Your Instructors
              </p>
              {teachers.length === 0 ? (
                <p className="text-xs font-bold text-gray-400 text-center py-4 italic">
                  You haven&apos;t followed anyone yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {teachers.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-2xl transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 font-black text-[10px] uppercase border border-emerald-50">
                        {t.name.charAt(0)}
                      </div>
                      <p className="font-bold text-gray-700 text-sm">
                        {t.name}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-8">
                System Summary
              </h3>
              <div className="space-y-4">
                <div className="bg-indigo-50 p-6 rounded-3xl">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">
                    Total Tasks
                  </p>
                  <p className="text-3xl font-black text-indigo-900">
                    {tasks.length}
                  </p>
                </div>
                <div className="bg-emerald-50 p-6 rounded-3xl">
                  <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">
                    Following
                  </p>
                  <p className="text-3xl font-black text-emerald-900">
                    {teachers.length}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Task Creation Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-10 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-3xl font-black text-gray-900 tracking-tighter">
                {editingTask ? "Edit Personal Task" : "New Personal Task"}
              </h3>
              <button
                onClick={() => {
                  setShowTaskModal(false);
                  setEditingTask(null);
                }}
                className="text-gray-400 hover:text-gray-900 text-4xl font-light"
              >
                ×
              </button>
            </div>
            <form
              onSubmit={handleCreateOrUpdateTask}
              className="p-10 space-y-6"
            >
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Task Name
                </label>
                <input
                  required
                  type="text"
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={taskForm.task_name}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, task_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Notes
                </label>
                <textarea
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  rows={3}
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, description: e.target.value })
                  }
                ></textarea>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                  Due Date
                </label>
                <input
                  type="datetime-local"
                  className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={taskForm.deadline}
                  onChange={(e) =>
                    setTaskForm({ ...taskForm, deadline: e.target.value })
                  }
                />
              </div>
              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  {editingTask ? "Update Personal Task" : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
