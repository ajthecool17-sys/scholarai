import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import Header from "@/components/Header";
import DashboardTabs from "@/components/DashboardTabs";
import { logout } from "./actions";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <>
      <Header variant="logged-in" onLogout={logout} />
      <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(circle_at_top,_#e0e7ff_0%,_#fafafa_40%)] px-4 pt-28 pb-20 sm:px-6 sm:pt-32 md:pt-40 print:bg-white print:px-0 print:pt-0 print:pb-0">
        <div className="mx-auto w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-8 md:p-10 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <p className="text-sm font-medium text-indigo-600 print:hidden">Dashboard</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 print:hidden">
            Welcome, {user.email}
          </h1>

          <DashboardTabs userId={user.id} />
        </div>
      </main>
    </>
  );
}
