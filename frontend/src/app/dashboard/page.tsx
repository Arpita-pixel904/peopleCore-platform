'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import LeaveModal from '@/components/LeaveModal';
import AiHrAssistant from '@/components/AiHrAssistant';
import {
  INITIAL_LEAVES,
  SAMPLE_PAYSLIPS,
  PERFORMANCE_REVIEWS,
  LeaveRequest,
  Role,
} from '@/lib/mockHrmsData';
import { fetchLeavesFromApi, submitLeaveDecisionToApi } from '@/lib/apiClient';

export default function DashboardPage() {
  const [role, setRole] = useState<Role>('EMPLOYEE');
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  const [apiConnected, setApiConnected] = useState<boolean>(false);
  const [checkedIn, setCheckedIn] = useState<boolean>(false);
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(INITIAL_LEAVES);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState<boolean>(false);
  const [leaveBalance, setLeaveBalance] = useState<number>(14);

  useEffect(() => {
    let active = true;
    fetchLeavesFromApi(role).then((res) => {
      if (!active) return;
      setApiConnected(res.live);
      if (res.live) {
        setLeaves(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, [role]);

  const handleAttendanceToggle = () => {
    if (!checkedIn) {
      setCheckedIn(true);
      setCheckInTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } else {
      setCheckedIn(false);
    }
  };

  const handleAddLeave = (newLeave: LeaveRequest) => {
    setLeaves((prev) => [newLeave, ...prev]);
  };

  const handleApproveReject = async (id: string, decision: 'APPROVED' | 'REJECTED') => {
    if (role !== 'MANAGER' && role !== 'HR_OFFICER' && role !== 'ADMIN') return;
    await submitLeaveDecisionToApi(id, decision, role);
    setLeaves((prev) =>
      prev.map((lv) => {
        if (lv.id === id && lv.status === 'PENDING') {
          if (decision === 'APPROVED') {
            setLeaveBalance((b) => Math.max(0, b - lv.days));
          }
          return { ...lv, status: decision };
        }
        return lv;
      })
    );
  };

  const canApproveLeaves = role === 'MANAGER' || role === 'HR_OFFICER' || role === 'ADMIN';
  const canViewPayrollAdmin = role === 'PAYROLL_SPECIALIST' || role === 'HR_OFFICER' || role === 'ADMIN';

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        role={role}
        onRoleChange={setRole}
        aiEnabled={aiEnabled}
        onToggleAi={() => setAiEnabled((prev) => !prev)}
      />

      <main className="max-w-7xl w-full mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Connection Status & KPI Bar */}
          <div className="flex items-center justify-between bg-white px-4 py-2 rounded-lg border text-xs">
            <span className="text-slate-600">Backend Integration Mode:</span>
            <span className={apiConnected ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
              {apiConnected ? 'Connected to Live API' : 'Offline Fallback Active'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-xs text-slate-500">Attendance Status</p>
              <p className="text-lg font-bold mt-1">{checkedIn ? `Clocked In (${checkInTime})` : 'Not Clocked In'}</p>
              <button
                type="button"
                onClick={handleAttendanceToggle}
                className="mt-3 w-full bg-slate-900 text-white text-xs py-1.5 rounded hover:bg-slate-800"
              >
                {checkedIn ? 'Clock Out' : 'Clock In Now'}
              </button>
            </div>

            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-xs text-slate-500">Available Paid Leave</p>
              <p className="text-lg font-bold mt-1">{leaveBalance} Days</p>
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(true)}
                className="mt-3 w-full bg-blue-600 text-white text-xs py-1.5 rounded hover:bg-blue-700"
              >
                + Apply Leave
              </button>
            </div>

            <div className="bg-white p-4 rounded-lg border shadow-sm">
              <p className="text-xs text-slate-500">Latest Net Payslip</p>
              <p className="text-lg font-bold mt-1">₹{SAMPLE_PAYSLIPS[0].netPay.toLocaleString('en-IN')}</p>
              <p className="text-xs text-emerald-600 mt-3 font-medium">{SAMPLE_PAYSLIPS[0].month} • Paid</p>
            </div>
          </div>

          {/* Leave Requests & Manager Approvals */}
          <section className="bg-white p-5 rounded-lg border shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-slate-800">Leave Requests & Approvals</h2>
              <span className="text-xs text-slate-500">
                {canApproveLeaves ? 'Approval Mode Enabled' : 'Self-Service View'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b text-xs text-slate-500">
                    <th className="py-2">Employee</th>
                    <th className="py-2">Type</th>
                    <th className="py-2">Dates</th>
                    <th className="py-2">Status</th>
                    {canApproveLeaves && <th className="py-2">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((lv) => (
                    <tr key={lv.id} className="border-b last:border-0">
                      <td className="py-2.5 font-medium">{lv.employeeName}</td>
                      <td className="py-2.5">{lv.leaveType} ({lv.days}d)</td>
                      <td className="py-2.5 text-xs text-slate-600">{lv.startDate} to {lv.endDate}</td>
                      <td className="py-2.5">
                        <span
                          className={`text-xs px-2 py-0.5 rounded font-medium ${
                            lv.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-700'
                              : lv.status === 'REJECTED'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </td>
                      {canApproveLeaves && (
                        <td className="py-2.5 space-x-2">
                          {lv.status === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveReject(lv.id, 'APPROVED')}
                                className="text-xs bg-emerald-600 text-white px-2 py-1 rounded"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveReject(lv.id, 'REJECTED')}
                                className="text-xs bg-red-600 text-white px-2 py-1 rounded"
                              >
                                Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-slate-400">Processed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Payslip & Performance Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white p-5 rounded-lg border shadow-sm">
              <h2 className="font-bold text-slate-800 mb-3">
                Payslip Breakdown {canViewPayrollAdmin && '(Payroll Admin View)'}
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Basic Salary</span>
                  <span>₹{SAMPLE_PAYSLIPS[0].basic.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">HRA + Allowances</span>
                  <span>₹{(SAMPLE_PAYSLIPS[0].hra + SAMPLE_PAYSLIPS[0].allowances).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-red-600">
                  <span>PF & Tax Deductions</span>
                  <span>-₹{SAMPLE_PAYSLIPS[0].deductions.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold border-t pt-2">
                  <span>Net Payable</span>
                  <span>₹{SAMPLE_PAYSLIPS[0].netPay.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </section>

            <section className="bg-white p-5 rounded-lg border shadow-sm">
              <h2 className="font-bold text-slate-800 mb-3">Performance Review</h2>
              {PERFORMANCE_REVIEWS.map((pr) => (
                <div key={pr.id} className="text-sm space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Cycle: {pr.cycle}</span>
                    <span className="text-blue-600">{pr.rating}</span>
                  </div>
                  <p className="text-xs text-slate-500">Reviewer: {pr.reviewer}</p>
                  <p className="text-xs text-slate-700 mt-2">{pr.remarks}</p>
                </div>
              ))}
            </section>
          </div>
        </div>

        {/* AI HR Assistant Panel */}
        <div className="lg:col-span-1">
          <AiHrAssistant
            enabled={aiEnabled}
            role={role}
            leaveBalance={leaveBalance}
            latestNetPay={SAMPLE_PAYSLIPS[0].netPay}
          />
        </div>
      </main>

      <LeaveModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        onSubmitLeave={handleAddLeave}
      />
    </div>
  );
}