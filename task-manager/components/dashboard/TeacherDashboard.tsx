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
  assignments: { student: { id: number, name: string } }[];
}

export default function TeacherDashboard() {
  const [students, setStudents] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Task Modal State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskForm, setTaskForm] = useState({
    task_name: "",
    description: "",
    deadline: "",
    is_personal: false,
    student_ids: [] as number[],
  });

  // Task List Modal State (Popup for all tasks)
  const [showTaskListModal, setShowTaskListModal] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [studentsData, tasksData] = await Promise.all([
        api.get("/users/my-students"),
        api.get("/tasks/my?limit=50"),
      ]);
      setStudents(studentsData.data || []);
      setTasks(tasksData.data || []);
    } catch (err: any) {
      console.error("[TeacherDashboard] Error fetching data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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
      setTaskForm({ task_name: "", description: "", deadline: "", is_personal: false, student_ids: [] });
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to save task");
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskForm({
      task_name: task.task_name,
      description: task.description || "",
      deadline: task.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : "",
      is_personal: task.is_personal,
      student_ids: task.assignments.map(a => a.student.id),
    });
    setShowTaskModal(true);
  };

  const handleDeleteTask = async (id: number) => {
    if (!confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      fetchData();
    } catch (err) {
      alert("Failed to delete task");
    }
  };

  const getRemainingDays = (deadline: string) => {
    if (!deadline) return "No deadline";
    const diff = new Date(deadline).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return <span className="text-red-600 font-black text-[9px] uppercase">Overdue</span>;
    if (days === 0) return <span className="text-amber-600 font-black text-[9px] uppercase">Due today</span>;
    return <span className="text-emerald-600 font-black text-[9px] uppercase">{days} days left</span>;
  };

  const handleStudentSelection = (studentId: number) => {
    setTaskForm(prev => ({
      ...prev,
      student_ids: prev.student_ids.includes(studentId)
        ? prev.student_ids.filter(id => id !== studentId)
        : [...prev.student_ids, studentId]
    }));
  };

  // Helper to get tasks assigned to a specific student
  const getTasksForStudent = (studentId: number) => {
    return tasks.filter(t => t.assignments.some(a => a.student.id === studentId));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Welcome Banner */}
      <div className="bg-white p-12 rounded-[40px] border border-gray-200 shadow-sm text-center relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-4xl font-black text-gray-900 mb-4 tracking-tighter">Teacher Hub</h2>
          <p className="text-gray-600 font-bold max-w-2xl mx-auto text-lg leading-relaxed">
            Manage your classroom efficiently. Track progress and assign tasks.
          </p>
        </div>
        <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-indigo-50 rounded-full blur-3xl opacity-50"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Student List with their assigned tasks */}
        <div className="lg:col-span-2 bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Your Students & Assignments</h3>
              <span className="bg-gray-100 px-4 py-1 rounded-full text-xs font-black text-gray-500 uppercase">{students.length} Total</span>
           </div>
           
           {loading ? (
              <p className="text-center py-10 text-gray-400 font-bold">Loading classroom...</p>
           ) : students.length === 0 ? (
             <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-[30px]">
                <p className="text-gray-400 font-black text-lg">No students linked.</p>
             </div>
           ) : (
             <div className="space-y-4">
                {students.map(s => {
                  const studentTasks = getTasksForStudent(s.id);
                  return (
                    <div key={s.id} className="p-6 bg-gray-50 rounded-3xl border border-gray-100 flex flex-col gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-white shadow-sm flex items-center justify-center text-indigo-600 font-black border border-indigo-50 text-xl">
                          {s.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-gray-900 text-lg leading-tight">{s.name}</p>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{s.email}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {studentTasks.length === 0 ? (
                          <p className="text-[10px] font-bold text-gray-400 italic">No tasks assigned yet.</p>
                        ) : (
                          studentTasks.map(st => (
                            <span key={st.id} className="bg-white px-3 py-1.5 rounded-xl border border-gray-200 text-[10px] font-black text-gray-700 shadow-sm">
                              {st.task_name}
                            </span>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
             </div>
           )}
        </div>

        {/* Task Stats & Actions */}
        <div className="bg-white p-10 rounded-[40px] border border-gray-200 shadow-sm hover:shadow-md transition-all">
           <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-8">Management</h3>
           <div className="space-y-6">
              <div className="bg-gray-50 p-6 rounded-3xl group cursor-pointer" onClick={() => setShowTaskListModal(true)}>
                 <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 group-hover:text-indigo-600 transition-colors">Total Tasks Created</p>
                 <p className="text-4xl font-black text-gray-900">{tasks.length}</p>
                 <p className="text-[10px] font-black text-indigo-600 mt-2 uppercase tracking-widest">Click to view/edit →</p>
              </div>
              <div className="pt-4 space-y-3">
                 <button 
                   onClick={() => { setEditingTask(null); setTaskForm({ task_name: "", description: "", deadline: "", is_personal: false, student_ids: [] }); setShowTaskModal(true); }}
                   className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black text-sm hover:bg-indigo-700 transition-all active:scale-95 shadow-xl shadow-indigo-100"
                 >
                    + Create New Task
                 </button>
                 <button 
                   onClick={() => setShowTaskListModal(true)}
                   className="w-full bg-gray-100 text-gray-900 py-4 rounded-2xl font-black text-sm hover:bg-gray-200 transition-all active:scale-95"
                 >
                    Manage All Tasks
                 </button>
              </div>
           </div>
        </div>
      </div>

      {/* Task Creation/Editing Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
              <h3 className="text-2xl font-black text-gray-900 tracking-tighter">{editingTask ? "Update Task" : "Create Task"}</h3>
              <button onClick={() => { setShowTaskModal(false); setEditingTask(null); }} className="text-gray-400 hover:text-gray-900 text-3xl font-light">×</button>
            </div>
            <form onSubmit={handleCreateOrUpdateTask} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Task Name</label>
                <input required type="text" className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none" value={taskForm.task_name} onChange={(e) => setTaskForm({ ...taskForm, task_name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Description</label>
                <textarea className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none" rows={3} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}></textarea>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Deadline</label>
                <input type="datetime-local" className="w-full bg-gray-50 border-none rounded-2xl p-4 text-gray-900 font-bold focus:ring-2 focus:ring-indigo-500 outline-none" value={taskForm.deadline} onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })} />
              </div>
              <div className="flex items-center gap-3 bg-indigo-50 p-4 rounded-2xl">
                <input type="checkbox" id="personal" className="w-5 h-5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer" checked={taskForm.is_personal} onChange={(e) => setTaskForm({ ...taskForm, is_personal: e.target.checked, student_ids: [] })} />
                <label htmlFor="personal" className="font-black text-indigo-900 cursor-pointer text-sm">Personal Task (Only visible to me)</label>
              </div>

              {!taskForm.is_personal && (
                <div className="space-y-3">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Assign to Students</label>
                  <div className="max-h-40 overflow-y-auto space-y-2 bg-gray-50 p-4 rounded-2xl">
                    {students.length === 0 ? (
                      <p className="text-xs font-bold text-gray-400">No students found.</p>
                    ) : (
                      students.map(s => (
                        <div key={s.id} className="flex items-center gap-3">
                          <input type="checkbox" id={`student-${s.id}`} checked={taskForm.student_ids.includes(s.id)} onChange={() => handleStudentSelection(s.id)} className="w-4 h-4 text-indigo-600 rounded cursor-pointer" />
                          <label htmlFor={`student-${s.id}`} className="font-bold text-gray-700 cursor-pointer text-sm">{s.name}</label>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="pt-4">
                <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95">
                  {editingTask ? "Update Task" : "Save Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task List Popup (View/Edit/Delete) */}
      {showTaskListModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[85vh] flex flex-col">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-white">
              <div>
                <h3 className="text-3xl font-black text-gray-900 tracking-tighter">Classroom Tasks</h3>
                <p className="text-gray-400 font-bold text-sm uppercase tracking-widest mt-1">Manage and monitor assignments</p>
              </div>
              <button onClick={() => setShowTaskListModal(false)} className="text-gray-400 hover:text-gray-900 text-4xl font-light">×</button>
            </div>
            
            <div className="flex-grow overflow-y-auto p-8">
              {tasks.length === 0 ? (
                <p className="text-center py-20 text-gray-400 font-black text-lg">No tasks found.</p>
              ) : (
                <div className="space-y-4">
                  {tasks.map(t => (
                    <div key={t.id} className="bg-gray-50 border border-gray-100 p-6 rounded-[30px] flex flex-col md:flex-row justify-between md:items-center gap-6">
                      <div className="space-y-2 flex-grow">
                        <div className="flex items-center gap-3">
                          <p className="font-black text-gray-900 text-xl">{t.task_name}</p>
                          <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${t.is_personal ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700'}`}>
                            {t.is_personal ? 'Personal' : 'Assigned'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-gray-500 line-clamp-2 max-w-md">{t.description || "No description provided."}</p>
                        <p className="text-xs font-black">{getRemainingDays(t.deadline)}</p>
                      </div>

                      {!t.is_personal && (
                        <div className="flex-shrink-0">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Assigned To ({t.assignments.length})</p>
                          <div className="flex -space-x-2">
                            {t.assignments.length > 0 ? t.assignments.slice(0, 5).map((a, i) => (
                              <div key={i} className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[10px] font-black text-indigo-600 shadow-sm uppercase" title={a.student.name}>
                                {a.student.name.charAt(0)}
                              </div>
                            )) : <span className="text-xs font-bold text-gray-300 italic">None</span>}
                            {t.assignments.length > 5 && (
                              <div className="w-8 h-8 rounded-full bg-gray-200 border border-white flex items-center justify-center text-[10px] font-black text-gray-600 shadow-sm">
                                +{t.assignments.length - 5}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-2">
                        <button onClick={() => handleEditTask(t)} className="px-4 py-2 bg-white text-gray-900 border border-gray-200 rounded-xl font-black text-xs hover:bg-indigo-600 hover:text-white transition-all shadow-sm">Edit</button>
                        <button onClick={() => handleDeleteTask(t.id)} className="px-4 py-2 bg-white text-red-600 border border-red-50 rounded-xl font-black text-xs hover:bg-red-600 hover:text-white transition-all shadow-sm">Delete</button>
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
