// ─── App Layout ───────────────────────────────────────────────────────────────

import { Outlet } from 'react-router-dom';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileNavigation } from '@/components/layout/MobileNavigation';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-ink">
      <Sidebar />
      <main id="main-content" className="min-h-screen pb-24 lg:pb-0 lg:pl-64">
        <Outlet />
      </main>
      <MobileNavigation />
    </div>
  );
}
