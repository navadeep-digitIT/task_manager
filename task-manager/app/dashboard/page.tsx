/**
 * @file dashboard/page.tsx
 * @description Server-side dashboard entry point.
 * Fetches initial session and task data on the server to eliminate loading waterfalls.
 */

import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import LogoutButton from "@/components/dashboard/LogoutButton";

// Dynamic imports for role-specific dashboards (client-side interactive)
const AdminDashboard = dynamic(
  () => import("@/components/dashboard/AdminDashboard"),
  {
    ssr: true,
  },
);

const TeacherDashboard = dynamic(
  () => import("@/components/dashboard/TeacherDashboard"),
  {
    ssr: true,
  },
);

const StudentDashboard = dynamic(
  () => import("@/components/dashboard/StudentDashboard"),
  {
    ssr: true,
  },
);

/**
 * Server-side data fetcher for the dashboard.
 */
async function getInitialData(role: string, accessToken: string) {
  const apiUrl =
    process.env.NEXT_PUBLIC_Backend_URL || "http://localhost:4000/api/v1";

  try {
    const headers = { Cookie: `access_token=${accessToken}` };

    if (role === "teacher") {
      const [studentsRes, tasksRes] = await Promise.all([
        fetch(`${apiUrl}/users/my-students`, { headers }),
        fetch(`${apiUrl}/tasks/my?limit=50`, { headers }),
      ]);
      return {
        initialStudents: (await studentsRes.json()).data || [],
        initialTasks: (await tasksRes.json()).data || [],
      };
    }

    if (role === "student") {
      const [tasksRes, teachersRes] = await Promise.all([
        fetch(`${apiUrl}/tasks/my?limit=50`, { headers }),
        fetch(`${apiUrl}/users/my-teachers`, { headers }),
      ]);
      return {
        initialTasks: (await tasksRes.json()).data || [],
        initialTeachers: (await teachersRes.json()).data || [],
      };
    }
  } catch (error) {
    console.error("[Dashboard RSC] Initial fetch failed:", error);
  }
  return {};
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const userCookie = cookieStore.get("user");
  const accessToken = cookieStore.get("access_token")?.value;

  if (!userCookie || !accessToken) {
    redirect("/login");
  }

  const user = JSON.parse(decodeURIComponent(userCookie.value));
  const initialData = await getInitialData(user.role, accessToken);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans">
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
              <LogoutButton />
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow p-6 md:p-12">
        <div className="max-w-7xl mx-auto">
          {user.role === "admin" && <AdminDashboard />}
          {user.role === "teacher" && <TeacherDashboard {...initialData} />}
          {user.role === "student" && <StudentDashboard {...initialData} />}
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
