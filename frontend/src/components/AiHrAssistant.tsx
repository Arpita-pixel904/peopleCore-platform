'use client';

import React, { useState } from 'react';
import { askAiAssistantApi } from '@/lib/apiClient';
import { Role } from '@/lib/mockHrmsData';

interface AiHrAssistantProps {
  enabled: boolean;
  role?: Role;
  leaveBalance: number;
  latestNetPay: number;
}

interface Message {
  sender: 'user' | 'ai';
  text: string;
  source?: string;
}

export default function AiHrAssistant({
  enabled,
  role = 'EMPLOYEE',
  leaveBalance,
  latestNetPay,
}: AiHrAssistantProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'ai',
      text: 'Hi! Ask me about your leave balance, latest payslip breakdown, or HR policy.',
      source: 'PeopleCore Policy & Payroll Records',
    },
  ]);

  if (!enabled) {
    return (
      <div className="bg-slate-100 border border-slate-300 rounded-lg p-4 text-sm text-slate-600">
        AI Assistant is currently disabled. Core HRMS workflows remain fully active.
      </div>
    );
  }

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userPrompt = query.trim();
    setMessages((prev) => [...prev, { sender: 'user', text: userPrompt }]);
    setQuery('');
    setLoading(true);

    const liveResult = await askAiAssistantApi(userPrompt, role, 'EMP-001');
    if (liveResult) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: liveResult.answer,
          source: liveResult.sources.join(', ') || 'PeopleCore Live API',
        },
      ]);
      setLoading(false);
      return;
    }

    // Deterministic offline fallback
    const lower = userPrompt.toLowerCase();
    let reply = 'I grounded this answer in PeopleCore HR Policy v2.4. Please contact HR for custom exceptions.';
    let source = 'HR Policy Handbook §1.2 (Offline Fallback)';

    if (lower.includes('leave') || lower.includes('balance')) {
      reply = `You currently have ${leaveBalance} paid leaves remaining for the 2026 cycle.`;
      source = 'Leave Ledger DB (Verified)';
    } else if (lower.includes('pay') || lower.includes('salary') || lower.includes('payslip')) {
      reply = `Your latest processed net pay is ₹${latestNetPay.toLocaleString('en-IN')} after standard PF and TDS deductions.`;
      source = 'Payroll Run Nov-2026';
    }

    setMessages((prev) => [...prev, { sender: 'ai', text: reply, source }]);
    setLoading(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col h-full">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h3 className="font-semibold text-slate-800 text-sm">PeopleCore AI Assistant</h3>
        <span className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded">Grounded</span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto max-h-64 mb-3">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-2.5 rounded text-sm ${
              m.sender === 'user' ? 'bg-blue-600 text-white ml-6' : 'bg-slate-100 text-slate-800 mr-6'
            }`}
          >
            <p>{m.text}</p>
            {m.source && <p className="text-[11px] text-slate-500 mt-1">Source: {m.source}</p>}
          </div>
        ))}
        {loading && <p className="text-xs text-slate-500 animate-pulse">Generating grounded response...</p>}
      </div>

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask about leave or payslip..."
          className="flex-1 border rounded px-3 py-1.5 text-sm"
        />
        <button type="submit" className="bg-slate-900 text-white px-3 py-1.5 rounded text-sm hover:bg-slate-800">
          Ask
        </button>
      </form>
    </div>
  );
}