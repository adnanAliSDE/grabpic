import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthProvider";
import { LoadingState } from "./Feedback";

export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState label="Checking your session" />;
  }
  if (!user) {
    return <Navigate to="/auth" replace state={{ returnTo: location.pathname }} />;
  }
  return <Outlet />;
}
