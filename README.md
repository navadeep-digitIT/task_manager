# EdTech Learning Task Manager

A specialized platform designed for educational environments to manage tasks with strict **Role-Based Access Control (RBAC)**. This project empowers students and teachers with structured task management, oversight, and progress tracking.

## 🏗️ Architecture

This repository is organized into two main parts:

- **`task-manager`**: The frontend application built with **Next.js 16**, **React 19**, and **Tailwind CSS 4**.
- **`task-manager-api`**: The backend services built with **NestJS**, **Prisma**, and **PostgreSQL**.

## ✨ Key Features

- **Role-Based Access Control (RBAC)**: Distinct permissions and dashboards for Students, Teachers, and Admins.
- **Task Lifecycle Management**: Full CRUD operations for tasks with secure ownership checks.
- **Teacher Oversight**: Teachers can create tasks for specific students and track their progress.
- **Student Dashboard**: Students can manage personal tasks and view assignments from their teachers.
- **Secure Authentication**: JWT-based authentication using HttpOnly cookies with Access and Refresh token rotation.
- **Rate Limiting & Security**: Protected by Helmet, global exception filtering, and request throttling.
- **Performance**: Server-side rendering (SSR) in Next.js and global caching in NestJS.

## 🚀 Getting Started

### Prerequisites

- **Node.js**: v20 or higher recommended.
- **Package Manager**: `npm` or `pnpm` (the backend uses `pnpm`).
- **Database**: A PostgreSQL instance.

---

### 1. Backend Setup (`task-manager-api`)

Navigate to the backend directory:
```bash
cd task-manager-api
```

Install dependencies:
```bash
pnpm install
```

Configure Environment Variables:
Create a `.env` file in the `task-manager-api` directory:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/task_db?schema=public"
JWT_ACCESS_SECRET="your_access_secret"
JWT_REFRESH_SECRET="your_refresh_secret"
PORT=4000
FRONTEND_URL="http://localhost:3000"
```

Initialize Database:
```bash
npx prisma migrate dev --name init
```

Start the Server:
```bash
pnpm run start:dev
```
The API will be available at `http://localhost:4000/api/v1`.

---

### 2. Frontend Setup (`task-manager`)

Navigate to the frontend directory:
```bash
cd ../task-manager
```

Install dependencies:
```bash
npm install
```

Configure Environment Variables:
Create a `.env.local` file in the `task-manager` directory:
```env
NEXT_PUBLIC_Backend_URL="http://localhost:4000/api/v1"
```

Start the Development Server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🧪 Testing

### Backend (Jest)
```bash
cd task-manager-api
pnpm run test        # Unit tests
pnpm run test:e2e    # End-to-end tests
```

### Frontend (Playwright)
```bash
cd task-manager
npm run test:e2e     # Playwright tests
```

## 🛠️ Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS 4, Zod, React Hook Form.
- **Backend**: NestJS, Prisma ORM, PostgreSQL, Passport.js, JWT, Bcrypt.
- **Tooling**: TypeScript, ESLint, Prettier, Playwright, Jest.

## 📄 License

This project is UNLICENSED.
