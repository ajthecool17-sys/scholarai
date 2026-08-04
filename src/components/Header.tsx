"use client";

import Link from "next/link";
import { useState } from "react";

type HeaderProps = {
  variant?: "logged-out" | "logged-in";
  onLogout?: () => Promise<void>;
};

export default function Header({ variant = "logged-out", onLogout }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 z-50 w-full border-b border-slate-200/60 bg-white/80 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" onClick={() => setIsMenuOpen(false)}>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
            <svg
              className="h-5 w-5 text-white"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18.75c1.052 0 2.062.18 3 .512v-14.25zM12 6.042A8.967 8.967 0 0118 3.75c1.052 0 2.062.18 3 .512v14.25a8.987 8.987 0 01-3 .512c-1.052 0-2.062.18-3 .512v-14.25z"
              />
            </svg>
          </div>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            ScholarAI
          </span>
        </Link>

        {variant === "logged-in" ? (
          <form action={onLogout}>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center rounded-full border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 sm:px-5"
            >
              Log out
            </button>
          </form>
        ) : (
          <>
            <nav className="hidden items-center gap-8 md:flex">
              <a
                href="#features"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
              >
                Features
              </a>
              <a
                href="#pricing"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
              >
                Pricing
              </a>
              <Link
                href="/login"
                className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                Get Started
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setIsMenuOpen((previous) => !previous)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-100 md:hidden"
            >
              {isMenuOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
                </svg>
              )}
            </button>
          </>
        )}
      </div>

      {variant === "logged-out" && isMenuOpen ? (
        <nav className="flex flex-col gap-1 border-t border-slate-200/60 bg-white px-4 py-3 md:hidden">
          <a
            href="#features"
            onClick={() => setIsMenuOpen(false)}
            className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-600"
          >
            Features
          </a>
          <a
            href="#pricing"
            onClick={() => setIsMenuOpen(false)}
            className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-600"
          >
            Pricing
          </a>
          <Link
            href="/login"
            onClick={() => setIsMenuOpen(false)}
            className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-indigo-600"
          >
            Login
          </Link>
          <Link
            href="/signup"
            onClick={() => setIsMenuOpen(false)}
            className="mt-1 rounded-full bg-indigo-600 px-3 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Get Started
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
