import { describe, it, expect, vi, afterEach } from 'vitest';
import { fetchLeavesFromApi, askAiAssistantApi } from '@/lib/apiClient';

describe('Assessment 11: Frontend-to-Backend API Client Wiring', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('1. Parses live leave records when backend API responds with 200', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          {
            id: 'LV-999',
            employeeName: 'Arpita Gupta',
            department: 'Engineering',
            leaveType: 'Earned Leave',
            startDate: '2026-12-24',
            endDate: '2026-12-25',
            days: 2,
            reason: 'Year-end break',
            status: 'APPROVED',
          },
        ],
      }),
    } as Response);

    const res = await fetchLeavesFromApi('EMPLOYEE');
    expect(res.live).toBe(true);
    expect(res.data[0].id).toBe('LV-999');
  });

  it('2. Falls back cleanly to local seed data when backend API is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const res = await fetchLeavesFromApi('EMPLOYEE');
    expect(res.live).toBe(false);
    expect(res.data.length).toBeGreaterThan(0);
  });

  it('3. Sends grounded prompt payload to AI assistant endpoint and returns cited answer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: {
          answer: 'Arpita Gupta (EMP-001) has 14 paid leave days remaining.',
          sources: ['employees/EMP-001', 'leaves_ledger'],
        },
      }),
    } as Response);

    const aiRes = await askAiAssistantApi('What is my leave balance?', 'EMPLOYEE');
    expect(aiRes?.live).toBe(true);
    expect(aiRes?.sources).toContain('employees/EMP-001');
  });
});