import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "../components/layout/Sidebar";
import Navbar from "../components/layout/Navbar";
import socketService from "../services/socketService";
import { resetQueueState } from "../features/queue/queueSlice";

// One shell for all four portals: responsive sidebar + top bar + content area.
export const PortalLayout = ({ role }) => {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (token) socketService.connect(token);
    return () => {
      socketService.disconnect();
      dispatch(resetQueueState());
    };
  }, [token, dispatch]);

  return (
    <div className="flex min-h-screen bg-gray-100">
      <div className={`fixed inset-0 z-30 bg-gray-900/40 lg:hidden ${navOpen ? "" : "hidden"}`} onClick={() => setNavOpen(false)} />
      <Sidebar role={role} open={navOpen} onNavigate={() => setNavOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <Navbar role={role} onMenu={() => setNavOpen((v) => !v)} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PortalLayout;
