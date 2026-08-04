import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden pt-32 pb-20 md:pt-40 md:pb-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-indigo-100/60 blur-3xl" />
        <div className="absolute top-40 right-0 h-[300px] w-[400px] rounded-full bg-violet-100/50 blur-3xl" />
      </div>

      <div className="mx-auto max-w-6xl px-6 text-center">
        <div className="animate-fade-in-up mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
          </span>
          Now in public beta
        </div>

        <h1 className="animate-fade-in-up animation-delay-100 mx-auto max-w-4xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
          Discover opportunities with{" "}
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            AI-powered
          </span>{" "}
          guidance
        </h1>

        <p className="animate-fade-in-up animation-delay-200 mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 md:text-xl">
          ScholarAI helps students discover opportunities, stay organized, and
          build standout applications — all with a personal AI mentor guiding
          every step toward college and beyond.
        </p>

        <div className="animate-fade-in-up animation-delay-300 mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            id="get-started"
            href="/signup"
            className="inline-flex h-12 items-center justify-center rounded-full bg-indigo-600 px-8 text-base font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:bg-indigo-700 hover:shadow-indigo-300"
          >
            Get Started
            <svg
              className="ml-2 h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
              />
            </svg>
          </Link>
          <a
            href="#features"
            className="inline-flex h-12 items-center justify-center rounded-full border border-slate-300 px-8 text-base font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
          >
            See Features
          </a>
        </div>

        <div className="animate-fade-in-up animation-delay-300 mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/50 sm:mt-16">
          <div className="rounded-xl bg-slate-50 p-4 text-left sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-400" />
              <div className="h-3 w-3 rounded-full bg-yellow-400" />
              <div className="h-3 w-3 rounded-full bg-green-400" />
            </div>
            <p className="font-mono text-sm text-slate-500">
              <span className="text-indigo-600">You:</span> Find summer
              programs for a student interested in biology
            </p>
            <p className="mt-3 font-mono text-sm text-slate-700">
              <span className="text-violet-600">ScholarAI:</span> Found 12
              matching summer programs, competitions, and scholarships. Here&apos;s
              a personalized plan to strengthen your application, plus
              deadlines added to your calendar...
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
