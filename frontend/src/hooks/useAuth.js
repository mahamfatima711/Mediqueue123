import { useCallback } from "react";
import { useSelector } from "react-redux";
import { roleDashboard } from "../utils/constants";

export const useAuth = () => {
  const { user, token, loading, error } = useSelector((state) => state.auth);
  const isAuthenticated = !!user;
  const homeFor = useCallback(() => roleDashboard(user?.role), [user]);
  return { user, token, loading, error, isAuthenticated, homeFor };
};

export default useAuth;
