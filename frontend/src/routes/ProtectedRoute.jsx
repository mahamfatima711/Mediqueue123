import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { roleDashboard } from "../utils/constants";
import { Spinner } from "../components/ui/States";

export const ProtectedRoute = ({ allowedRoles = [], children }) => {
  const { user, loading } = useSelector((state) => state.auth);
  if (loading) return <Spinner label="Restoring your session…" />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles.length && !allowedRoles.includes(user.role)) {
    return <Navigate to={roleDashboard(user.role)} replace />;
  }
  return children;
};

export const GuestRoute = ({ children }) => {
  const { user, loading } = useSelector((state) => state.auth);
  if (loading) return <Spinner label="Checking session…" />;
  if (user) return <Navigate to={roleDashboard(user.role)} replace />;
  return children;
};

export default ProtectedRoute;
