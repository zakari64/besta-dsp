'use client';

import { useState } from 'react';
import { Sidebar } from '@/components/sidebar';
import { TopNav } from '@/components/topnav';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopNav onMenuClick={() => setSidebarOpen(true)} />

        {/* Scrollable content with subtle gradient background */}
        <main className="flex-1 overflow-y-auto bg-slate-50/80 dark:bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
