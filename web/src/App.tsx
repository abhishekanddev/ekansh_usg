import { Navigate, Route, Routes } from "react-router-dom";
import { type ReactNode } from "react";
import { useAuth } from "./lib/auth";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Patients } from "./pages/Patients";
import { NewReport } from "./pages/NewReport";
import { Reports } from "./pages/Reports";
import { Templates } from "./pages/Templates";
import { Admin } from "./pages/Admin";
import { Verify } from "./pages/Verify";
import { Onboarding } from "./pages/Onboarding";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="grid place-items-center min-h-screen text-[var(--color-muted)]">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!user.hospitalId) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

function RequireOnboarding({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="grid place-items-center min-h-screen text-[var(--color-muted)]">Loading…</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.hospitalId) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/verify/:code" element={<Verify />} />
      <Route path="/onboarding" element={<RequireOnboarding><Onboarding /></RequireOnboarding>} />
      <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
      <Route path="/patients" element={<RequireAuth><Patients /></RequireAuth>} />
      <Route path="/reports" element={<RequireAuth><Reports /></RequireAuth>} />
      <Route path="/reports/new" element={<RequireAuth><NewReport /></RequireAuth>} />
      <Route path="/reports/:draftId/edit" element={<RequireAuth><NewReport /></RequireAuth>} />
      <Route path="/templates" element={<RequireAuth><Templates /></RequireAuth>} />
      <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
