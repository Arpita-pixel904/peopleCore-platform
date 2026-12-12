'use client';

import React, { useState } from 'react';
import { z } from 'zod';
import { LeaveRequest } from '@/lib/mockHrmsData';

const leaveSchema = z.object({
  leaveType: z.enum(['Casual Leave', 'Sick Leave', 'Earned Leave']),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  reason: z.string().min(5, 'Reason must be at least 5 characters'),
});

interface LeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitLeave: (newLeave: LeaveRequest) => void;
}

export default function LeaveModal({ isOpen, onClose, onSubmitLeave }: LeaveModalProps) {
  const [leaveType, setLeaveType] = useState<'Casual Leave' | 'Sick Leave' | 'Earned Leave'>('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = leaveSchema.safeParse({ leaveType, startDate, endDate, reason });
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      setError('End date cannot be earlier than start date');
      return;
    }

    const diffTime = Math.abs(new Date(endDate).getTime() - new Date(startDate).getTime());
    const days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    onSubmitLeave({
      id: `LV-${Math.floor(100 + Math.random() * 900)}`,
      employeeName: 'Arpita Gupta',
      department: 'Engineering',
      leaveType,
      startDate,
      endDate,
      days,
      reason,
      status: 'PENDING',
    });

    setStartDate('');
    setEndDate('');
    setReason('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
        <h2 className="text-lg font-bold mb-4">Apply for Leave</h2>
        {error && (
          <div role="alert" className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Leave Type</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as any)}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Earned Leave">Earned Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input
                type="date"
                aria-label="Start Date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">End Date</label>
              <input
                type="date"
                aria-label="End Date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Reason</label>
            <textarea
              rows={3}
              placeholder="Enter valid reason..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border rounded">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}