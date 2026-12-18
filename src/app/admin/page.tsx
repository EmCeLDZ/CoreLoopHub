'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="space-y-1">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-amber-400">
          <ShieldCheck className="h-4 w-4" />
          Strefa Administratora
        </span>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Panel Zarządzania CoreLoop Project
        </h1>
        <p className="text-sm text-slate-400">
          Zarządzanie uprawnieniami, monitorowanie alertów Anti-Blocker (&gt;48h / &gt;72h) oraz
          szybka moderacja projektów i huba.
        </p>
      </div>

      <AdminDashboard />
    </div>
  );
}
