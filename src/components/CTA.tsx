import Link from "next/link";

export default function CTA() {
  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 px-6 py-12 text-center sm:px-8 sm:py-16 md:px-16">
          <div className="pointer-events-none absolute inset-0 opacity-20">
            <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/30 blur-2xl" />
            <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-white/20 blur-2xl" />
          </div>

          <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to build your standout application?
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-indigo-100">
            Join thousands of high school students who use ScholarAI to
            discover opportunities and stay organized. Start for free — no
            credit card required.
          </p>
          <Link
            href="/signup"
            className="relative mt-8 inline-flex h-12 items-center justify-center rounded-full bg-white px-8 text-base font-semibold text-indigo-700 transition-all hover:bg-indigo-50 hover:shadow-lg"
          >
            Get Started
          </Link>
        </div>
      </div>
    </section>
  );
}
