// ─── App Router ───────────────────────────────────────────────────────────────

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/constants/routes';

// Layouts
import { AppLayout } from '@/layouts/AppLayout';

// Public Pages
import { Landing } from '@/pages/Landing';
import { Login } from '@/pages/auth/Login';
import { Register } from '@/pages/auth/Register';

// Onboarding
import { Onboarding } from '@/pages/Onboarding';

// App Pages
import { Dashboard } from '@/pages/dashboard/Dashboard';
import { FindLeads } from '@/pages/leads/FindLeads';
import { Opportunities } from '@/pages/opportunities/Opportunities';
import { OpportunityDetails } from '@/pages/opportunities/OpportunityDetails';
import { SavedOpportunities } from '@/pages/opportunities/SavedOpportunities';
import { Profile } from '@/pages/profile/Profile';
import { EditProfile } from '@/pages/profile/EditProfile';
import { Settings } from '@/pages/Settings';
import { Admin } from '@/pages/admin/Admin';
import { NotFound } from '@/pages/NotFound';

// ─── Protected Route ─────────────────────────────────────────────────────────
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen bg-ink" />;
  if (!isAuthenticated) return <Navigate to={ROUTES.LOGIN} replace />;
  return <>{children}</>;
}

// ─── Public Route (redirect if logged in) 
function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen bg-ink" />;
  if (isAuthenticated) return <Navigate to={ROUTES.DASHBOARD} replace />;
  return <>{children}</>;
}

// Keeps the admin screen out of an ordinary user's way. This is presentation
// only — /api/admin checks the signed-in email on every request, so removing
// this guard in the browser gains nothing.
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen bg-ink" />;
  if (!user?.isAdmin) return <Navigate to={ROUTES.DASHBOARD} replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path={ROUTES.HOME} element={<Landing />} />
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path={ROUTES.REGISTER}
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />

      {/* Onboarding (requires auth) */}
      <Route
        path={ROUTES.ONBOARDING}
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />

      {/* App (authenticated) */}
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
        <Route path={ROUTES.FIND_LEADS} element={<FindLeads />} />
        <Route path={ROUTES.OPPORTUNITIES} element={<Opportunities />} />
        <Route path={ROUTES.OPPORTUNITY_DETAIL_PATTERN} element={<OpportunityDetails />} />
        <Route path={ROUTES.SAVED} element={<SavedOpportunities />} />
        <Route path={ROUTES.PROFILE} element={<Profile />} />
        <Route path={ROUTES.PROFILE_EDIT} element={<EditProfile />} />
        <Route path={ROUTES.SETTINGS} element={<Settings />} />
        <Route path={ROUTES.ADMIN} element={<AdminRoute><Admin /></AdminRoute>} />
      </Route>

      {/* 404 */}
      <Route path={ROUTES.NOT_FOUND} element={<NotFound />} />
    </Routes>
  );
}
