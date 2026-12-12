import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import DashboardPage from '@/app/dashboard/page';

describe('Assessment 01: PeopleCore HRMS Frontend', () => {
  it('renders main dashboard sections and allows attendance clock-in', () => {
    render(<DashboardPage />);
    expect(screen.getByText(/PeopleCore HRMS/i)).toBeDefined();
    const clockBtn = screen.getByRole('button', { name: /Clock In Now/i });
    fireEvent.click(clockBtn);
    expect(screen.getByText(/Clocked In/i)).toBeDefined();
  });

  it('validates invalid leave input and blocks empty submission', () => {
    render(<DashboardPage />);
    fireEvent.click(screen.getByRole('button', { name: /\+ Apply Leave/i }));
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('enforces authorization boundary for leave approvals based on role', () => {
    render(<DashboardPage />);
    // Default role is EMPLOYEE -> Approve button should not exist
    expect(screen.queryByRole('button', { name: /^Approve$/i })).toBeNull();

    // Switch role to MANAGER
    const roleSelect = screen.getByLabelText(/Role Selector/i);
    fireEvent.change(roleSelect, { target: { value: 'MANAGER' } });
    expect(screen.getAllByRole('button', { name: /^Approve$/i }).length).toBeGreaterThan(0);
  });

  it('gracefully disables AI Assistant without breaking core HRMS', () => {
    render(<DashboardPage />);
    const toggleBtn = screen.getByRole('button', { name: /AI Assistant: ON/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText(/AI Assistant is currently disabled/i)).toBeDefined();
  });
});