/**
 * @file components/dashboard/TeacherDashboard.tsx
 * @description specialized interface for educators.
 * Enables teachers to manage their classroom, assign tasks to specific students,
 * and monitor progress.
 */

"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

interface User {
  id: number;
  name: string;
  email: string;
  role: "admin" | "teacher" | "student";
}

interface Task {
  id: number;
  task_name: string;
  description: string;
  deadline: string;
  is_personal: boolean;
  assignments: { student: { id: number; name: string } }[];
}

/**
 * TeacherDashboard Component
 * Core functionality includes classroom management and targeted task distribution.
 */
export default function TeacherDashboard({ 
  initialStudents = [], 
  initialTasks = [] 
}: { 
  initialStudents?: User[], 
  initialTasks?: Task[] 
}) {
  // classroom and task data
  const [students, setStudents] = useState<User[]>(initialStudents);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [loading, setLoading] = useState(initialStudents.length === 0);

  // Modal control states
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState({
    task_name: "",
    description: "",
    deadline: "",
    is_personal: false,
    student_ids: [] as number[],
  });

  // Task List Oversight Modal
  const [showTaskListModal, setShowTaskListModal] = useState(false);

  /**
   * Fetches linked students and tasks created by this teacher.
   */
  const fetchData = useCallback(async () => {
    // Only show loading if we don't have initial data to prevent flash
    if (students.length === 0) setLoading(true);
    try {
      const [studentsData, tasksData] = await Promise.all([
        api.get("/users/my-students"),
        api.get("/tasks/my?limit=50"),
      ]);
      setStudents(studentsData.data || []);
      setTasks(tasksData.data || []);
    } catch (err: unknown) {
      console.error("[TeacherDashboard] Classroom sync error:", err);
    } finally {
      setLoading(false);
    }
  }, [students.length]);

  useEffect(() => {
    // If we have initial data, we might not need to fetch immediately
    if (initialStudents.length === 0 && initialTasks.length === 0) {
      fetchData();
    }
  }, [fetchData, initialStudents.length, initialTasks.length]);

  /**
   * Handles submission for new assignments or task updates.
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
        is_personal: false,
        student_ids: [],
      });
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to save task");
    }
  };

  /**
   * Deadline status utility.
   */
  const getRemainingDays = (deadline: string) => {
    if (!deadline) return "No deadline";
    const diff = new Date(deadline).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0)
      return (
        <span className="text-red-600 font-black text-[9px] uppercase">
          Overdue
        </span>
      );
    if (days === 0)
      return (
        <span className="text-amber-600 font-black text-[9px] uppercase">
          Due today
        </span>
      );
    return (
      <span className="text-emerald-600 font-black text-[9px] uppercase">
        {days} days left
      </span>
    );
  };

  /**
   * Toggles student selection for an assignment.
   */
  const handleStudentSelection = (studentId: number) => {
    setTaskForm((prev) => ({
      ...prev,
      student_ids: prev.student_ids.includes(studentId)
        ? prev.student_ids.filter((id) => id !== studentId)
        : [...prev.student_ids, studentId],
    }));
  };

  /**
   * Deletes a task after confirmation.
   */
  const handleDeleteTask = async (id: number) => {
    if (!confirm("Are you sure you want to delete this task?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to delete task");
    }
  };

  /**
   * Prepares the form for editing an existing task.
   */
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskForm({
      task_name: task.task_name,
      description: task.description || "",
      deadline: task.deadline
        ? new Date(task.deadline).toISOString().slice(0, 16)
        : "",
      is_personal: task.is_personal,
      student_ids: task.assignments.map((a) => a.student.id),
    });
    setShowTaskListModal(false);
    setShowTaskModal(true);
  };

  /**
   * Filters global task list for a specific student's assignments.
   */
  const getTasksForStudent = (studentId: number) => {
    return tasks.filter((t) =>
      t.assignments.some((a) => a.student.id === studentId),
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Welcome Banner */}
      <div className="bg-white p-12 rounded-[40px] border border-gray-200 shadow-sm text-center relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tighter">
            Teacher Hub
          </h2>
          <p className="text-gray-600 font-bold max-w-2xl mx-auto text-lg leading-relaxed">
            Manage your classroom efficiently. Track progress and assign tasks.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Student Classroom Roster */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-2xl font-black text-gray-900 tracking-tight">
              Your Students & Assignments
            </h3>
            <span className="bg-gray-100 px-4 py-1 rounded-full text-xs font-black text-gray-500 uppercase">
              {students.length} Total
            </span>
          </div>

          {loading ? (
            <p className="text-center py-10 text-gray-400 font-bold">
              Loading classroom...
            </p>
          ) : students.length === 0 ? (
            <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-[30px]">
              <p className="text-gray-400 font-black text-lg">
                No students linked.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {students.map((s) => {
                const studentTasks = getTasksForStudent(s.id);
                return (
                  <div
                    key={s.id}
                    className="p-6 bg-gray-50 rounded-3xl border border-gray-100 flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-indigo-600 font-black border border-indigo-50 text-xl">
                        {s.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-gray-900 text-lg leading-tight">
                          {s.name}
                        </p>
                        <p className="text-xs font-bold text-gray-400 tracking-widest">
                          {s.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {studentTasks.map((st) => (
                        <span
                          key={st.id}
                          className="bg-white px-3 py-1.5 rounded-xl border border-gray-200 text-[10px] font-black text-gray-700 shadow-sm"
                        >
                          {st.task_name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Action Center */}
        <div className="bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
          <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-8">
            Management
          </h3>
          <div className="space-y-6">
            <div
              className="bg-gray-50 p-6 rounded-3xl group cursor-pointer"
              onClick={() => setShowTaskListModal(true)}
            >
              <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 group-hover:text-indigo-600 transition-colors">
                Total Tasks Created
              </p>
              <p className="text-4xl font-black text-gray-900">
                {tasks.length}
              </p>
              <p className="text-[10px] font-black text-indigo-600 mt-2 uppercase tracking-widest">
                Click to view/edit →
              </p>
            </div>
            <div className="pt-4 space-y-3">
              <button
                onClick={() => {
                  setEditingTask(null);
                  setTaskForm({
                    task_name: "",
                    description: "",
                    deadline: "",
                    is_personal: false,
                    student_ids: [],
                  });
                  setShowTaskModal(true);
                }}
                className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all active:scale-95 shadow-xl shadow-indigo-100"
              >
                + Create New Task
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Assignment Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-2xl font-black text-gray-900 tracking-tighter">
                {editingTask ? "Update Task" : "Create Task"}
              </h3>
              <button
                onClick={() => {
                  setShowTaskModal(false);
                  setEditingTask(null);
                }}
                className="text-gray-400 hover:text-gray-900 text-3xl font-light"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateOrUpdateTask} className="p-8 space-y-6">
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
                  Description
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
                  Deadline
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

              {!taskForm.is_personal && (
                <div className="space-y-3">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">
                    Assign to Students
                  </label>
                  <div className="max-h-40 overflow-y-auto space-y-2 bg-gray-50 p-4 rounded-2xl">
                    {students.map((s) => (
                      <div key={s.id} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id={`student-${s.id}`}
                          checked={taskForm.student_ids.includes(s.id)}
                          onChange={() => handleStudentSelection(s.id)}
                          className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                        />
                        <label
                          htmlFor={`student-${s.id}`}
                          className="font-bold text-gray-700 cursor-pointer text-sm"
                        >
                          {s.name}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
                >
                  {editingTask ? "Update Task" : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Oversight Modal: Detailed management of created tasks */}
      {showTaskListModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-4xl overflow-hidden shadow-2xl animate-in slide-in-from-bottom-8 duration-300 max-h-[85vh] flex flex-col">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-white">
              <div>
                <h3 className="text-2xl font-black text-gray-900 tracking-tighter">
                  Task Oversight
                </h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
                  Review and manage your assignments
                </p>
              </div>
              <button
                onClick={() => setShowTaskListModal(false)}
                className="text-gray-400 hover:text-gray-900 text-3xl font-light"
              >
                ×
              </button>
            </div>

            <div className="flex-grow overflow-y-auto p-8">
              {tasks.length === 0 ? (
                <div className="text-center py-20 bg-gray-50 rounded-[30px] border-2 border-dashed border-gray-200">
                  <p className="text-gray-400 font-black">
                    You haven't created any tasks yet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tasks.map((t) => (
                    <div
                      key={t.id}
                      className="bg-gray-50 p-6 rounded-3xl border border-gray-100 hover:border-indigo-100 transition-colors group"
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex-grow">
                          <h4 className="font-black text-gray-900 text-lg leading-tight group-hover:text-indigo-600 transition-colors">
                            {t.task_name}
                          </h4>
                          <div className="mt-2">
                            {getRemainingDays(t.deadline)}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditTask(t)}
                            className="p-2 bg-white rounded-xl shadow-sm border border-gray-200 text-gray-400 hover:text-indigo-600 transition-colors"
                            title="Edit task"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                              />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteTask(t.id)}
                            className="p-2 bg-white rounded-xl shadow-sm border border-gray-200 text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete task"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 font-medium line-clamp-2 mb-4">
                        {t.description || "No description provided."}
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {t.assignments.slice(0, 3).map((a, i) => (
                            <div
                              key={i}
                              className="w-6 h-6 rounded-full bg-indigo-100 border-2 border-white flex items-center justify-center text-[8px] font-black text-indigo-600 uppercase"
                              title={a.student.name}
                            >
                              {a.student.name.charAt(0)}
                            </div>
                          ))}
                          {t.assignments.length > 3 && (
                            <div className="w-6 h-6 rounded-full bg-gray-100 border-2 border-white flex items-center justify-center text-[8px] font-black text-gray-400">
                              +{t.assignments.length - 3}
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                          {t.assignments.length} Assignments
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
