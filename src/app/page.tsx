import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAuthToken, getSessionCookieName } from "@/lib/auth";
import SignInForm from "@/components/auth/SignInForm";

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;

  if (token) {
    const payload = verifyAuthToken(token);
    if (payload) {
      if (payload.roleName === "Super Admin") {
        redirect("/super-admin/companies");
      } else {
        redirect("/dashboard");
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-brand-500/10 dark:bg-brand-500/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-brand-600/10 dark:bg-brand-600/5 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md px-6 py-8">
        {/* Logo / Branding */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">HRMS Platform</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Human Resource Management System</p>
        </div>

        {/* Sign In Card */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Welcome back</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Sign in to your account to continue
            </p>
          </div>
          <SignInForm />
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-6">
          &copy; {new Date().getFullYear()} HRMS Platform. All rights reserved.
        </p>
      </div>
    </div>
  );
}
