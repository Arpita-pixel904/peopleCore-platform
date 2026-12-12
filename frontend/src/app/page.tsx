import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-xl bg-white p-8 rounded-xl shadow border border-slate-200">
        <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
          Enterprise Workforce Management
        </span>
        <h1 className="text-3xl font-bold mt-2 text-slate-900">PeopleCore HRMS</h1>
        <p className="text-slate-600 mt-3 text-sm leading-relaxed">
          Unified platform for employee onboarding, shift attendance, leave approvals, payroll computation, and AI-assisted HR workflows.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/dashboard"
            className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            Open HRMS Dashboard
          </Link>
          <Link
            href="/login"
            className="border border-slate-300 text-slate-700 px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-50"
          >
            Employee Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}