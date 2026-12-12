'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('arpita.gupta@peoplecore.in');
  const [password, setPassword] = useState('Password@123');
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 6) {
      setError('Invalid credentials. Please enter a valid corporate email and password.');
      return;
    }
    router.push('/dashboard');
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <form onSubmit={handleLogin} className="bg-white p-6 rounded-lg shadow border max-w-sm w-full space-y-4">
        <h1 className="text-xl font-bold text-slate-900">Sign in to PeopleCore</h1>
        {error && <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{error}</p>}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2 text-sm"
            required
          />
        </div>
        <button type="submit" className="w-full bg-slate-900 text-white py-2 rounded text-sm font-medium">
          Sign In
        </button>
      </form>
    </main>
  );
}