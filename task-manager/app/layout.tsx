/**
 * @file layout.tsx
 * @description Root layout component for the Task Manager application.
 * Defines the base HTML structure, global fonts, and metadata.
 */

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// Configure primary sans-serif font
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Configure monospace font for code blocks/technical data
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/**
 * Metadata configuration for SEO and browser tab information.
 */
export const metadata: Metadata = {
  title: "Task Manager",
  description:
    "Manage student and teacher tasks effectively with our intuitive task management platform.",
};

/**
 * RootLayout component that wraps all pages in the application.
 * @param {Readonly<{children: React.ReactNode}>} props - Component props containing children elements.
 * @returns {JSX.Element} The base HTML document structure.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
