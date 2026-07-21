export default function Footer() {
  return (
    <footer className="border-t border-slate-200 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600">
            <svg
              className="h-4 w-4 text-white"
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
          <span className="text-sm font-semibold text-slate-900">ScholarAI</span>
        </div>
        <p className="text-sm text-slate-500">
          &copy; {new Date().getFullYear()} ScholarAI. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
