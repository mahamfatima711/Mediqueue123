import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Bell, ChevronDown, LogOut, Menu, Radio } from "lucide-react";
import { logout } from "../../features/auth/authSlice";
import {
  fetchNotifications, markNotificationRead, markAllNotificationsRead,
} from "../../features/notifications/notificationSlice";
import { formatStamp } from "../../utils/date";

export const Navbar = ({ role, onMenu }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const notifications = useSelector((state) => state.notifications);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (user) dispatch(fetchNotifications());
  }, [dispatch, user]);

  useEffect(() => {
    const onClick = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setBellOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const doLogout = async () => {
    await dispatch(logout());
    navigate("/login", { replace: true });
  };

  const roleLabel = { patient: "Patient", doctor: "Doctor", receptionist: "Reception", admin: "Administrator" }[role] || role;

  return (
    <header ref={wrapRef} className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onMenu} className="rounded-lg border border-gray-200 p-2 text-gray-500 lg:hidden">
          <Menu size={16} />
        </button>
        <div className="hidden items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-600 sm:flex">
          <Radio size={12} className="text-green-500" />
          {roleLabel} portal
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative">
          <button onClick={() => setBellOpen((v) => !v)} className="relative rounded-lg border border-gray-200 bg-white p-2 text-gray-600 hover:bg-gray-50">
            <Bell size={16} />
            {notifications.unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {notifications.unread}
              </span>
            )}
          </button>
          {bellOpen && (
            <div className="absolute right-0 top-11 w-80 rounded-xl border border-gray-200 bg-white shadow-raised">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2">
                <p className="text-xs font-bold text-gray-700">Notifications</p>
                <button onClick={() => dispatch(markAllNotificationsRead())} className="text-[11px] font-semibold text-gray-500 hover:text-gray-800">
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.items.length === 0 && <p className="px-4 py-6 text-center text-xs text-gray-400">No notifications yet.</p>}
                {notifications.items.map((item) => (
                  <button key={item.id} onClick={() => dispatch(markNotificationRead(item.id))}
                    className={`block w-full border-b border-gray-50 px-4 py-2 text-left hover:bg-gray-50 ${item.isRead ? "opacity-60" : ""}`}>
                    <p className="text-xs font-semibold text-gray-800">{item.type.replace(/_/g, " ")}</p>
                    <p className="mt-0.5 text-[11px] text-gray-500">
                      {item.payload?.doctorName ? `Dr. ${item.payload.doctorName} · ` : ""}
                      {item.payload?.date ? `${item.payload.date} ${item.payload.time || ""}` : ""}
                      {item.payload?.tokenNumber ? `Token ${item.payload.tokenNumber}` : ""}
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-400">{formatStamp(item.createdAt)}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setMenuOpen((v) => !v)} className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-left hover:bg-gray-50">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-800 text-xs font-bold text-white">
              {(user?.name || "?").charAt(0).toUpperCase()}
            </span>
            <span className="hidden sm:block">
              <span className="block text-xs font-semibold text-gray-800">{user?.name}</span>
              <span className="block text-[10px] text-gray-500">{user?.email}</span>
            </span>
            <ChevronDown size={14} className="text-gray-400" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-12 w-44 rounded-xl border border-gray-200 bg-white py-1 shadow-raised">
              <button onClick={doLogout} className="flex w-full items-center gap-2 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                <LogOut size={14} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
