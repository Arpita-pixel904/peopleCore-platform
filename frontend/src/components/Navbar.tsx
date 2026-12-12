'use client';

import React from 'react';
import { Role } from '@/lib/mockHrmsData';

interface NavbarProps {
  role: Role;
  onRoleChange: (role: Role) => void;
  aiEnabled: boolean;
  onToggleAi: () => void;
}

export default function Navbar({ role, onRoleChange, aiEnabled, onToggleAi }: NavbarProps) {
  return (
    <header className="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-4 shadow">
      <div>
        <h1 className="text-xl font-bold tracking-tight">PeopleCore HRMS</h1>
        <p className="text-xs text-slate-400">Employee Lifecycle, Attendance, Leave & Payroll</p>
      </div>

      <div className="flex items-center gap-4">
        <label className="text-xs text-slate-300 flex items-center gap-2">
          Active Role:
          <select
            aria-label="Role Selector"
            value={role}
            onChange={(e) => onRoleChange(e.target.value as Role)}
            className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-white"
          >
            <option value="EMPLOYEE">Employee</option>
            <option value="MANAGER">Manager</option>
            <option value="HR_OFFICER">HR Officer</option>
            <option value="PAYROLL_SPECIALIST">Payroll Specialist</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </label>

        <button
          type="button"
          onClick={onToggleAi}
          className={`px-3 py-1.5 rounded text-xs font-medium transition ${
            aiEnabled ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-slate-700 hover:bg-slate-600'
          }`}
        >
          AI Assistant: {aiEnabled ? 'ON' : 'OFF'}
        </button>
      </div>
    </header>
  );
}