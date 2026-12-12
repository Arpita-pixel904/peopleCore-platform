import { INITIAL_LEAVES, LeaveRequest, Role } from './mockHrmsData';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1';

export interface ApiSyncResult<T> {
  data: T;
  live: boolean;
}

export async function fetchLeavesFromApi(role: Role, userId = 'EMP-001'): Promise<ApiSyncResult<LeaveRequest[]>> {
  try {
    const res = await fetch(`${API_BASE}/leaves`, {
      headers: {
        'x-user-role': role,
        'x-user-id': userId,
      },
    });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    const body = await res.json();
    const mapped: LeaveRequest[] = (body.data || []).map((item: any) => ({
      id: item.id,
      employeeName: item.employeeName || 'Employee',
      department: item.department || 'Engineering',
      leaveType: item.leaveType,
      startDate: item.startDate,
      endDate: item.endDate,
      days: item.days,
      reason: item.reason,
      status: item.status,
    }));
    return { data: mapped.length > 0 ? mapped : INITIAL_LEAVES, live: true };
  } catch {
    return { data: INITIAL_LEAVES, live: false };
  }
}

export async function submitLeaveDecisionToApi(
  leaveId: string,
  decision: 'APPROVED' | 'REJECTED',
  role: Role,
  userId = 'EMP-002'
): Promise<{ ok: boolean; live: boolean }> {
  try {
    const res = await fetch(`${API_BASE}/leaves/${leaveId}/decision`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-id': userId,
      },
      body: JSON.stringify({ decision }),
    });
    return { ok: res.ok, live: true };
  } catch {
    // Graceful local state fallback when backend server is not running
    return { ok: true, live: false };
  }
}

export async function askAiAssistantApi(
  prompt: string,
  role: Role,
  employeeId = 'EMP-001'
): Promise<{ answer: string; sources: string[]; live: boolean } | null> {
  try {
    const res = await fetch(`${API_BASE}/ai/assist`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': role,
        'x-user-id': employeeId,
      },
      body: JSON.stringify({ employeeId, prompt }),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return {
      answer: body.data.answer,
      sources: body.data.sources || [],
      live: true,
    };
  } catch {
    return null;
  }
}