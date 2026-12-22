import { NavLink } from "react-router-dom";
import { Activity } from "lucide-react";

const navFor = (role) => {
  if (role === "patient") {
    return [
      { to: "/patient/dashboard", label: "Dashboard" },
      { to: "/patient/doctors", label: "Find Doctors" },
      { to: "/patient/book", label: "Book Appointment" },
      { to: "/patient/appointments", label: "My Appointments" },
      { to: "/patient/queue", label: "My Queue" },
      { to: "/patient/prescriptions", label: "Prescriptions" },
      { to: "/patient/profile", label: "Profile" },
    ];
  }
  if (role === "doctor") {
    return [
      { to: "/doctor/dashboard", label: "Dashboard" },
      { to: "/doctor/queue", label: "Patient Queue" },
      { to: "/doctor/appointments", label: "Appointments" },
      { to: "/doctor/consultations", label: "Consultations" },
      { to: "/doctor/referrals", label: "Referrals" },
      { to: "/doctor/schedule", label: "Schedule & Leave" },
      { to: "/doctor/profile", label: "Profile" },
    ];
  }
  if (role === "receptionist") {
    return [
      { to: "/reception/dashboard", label: "Dashboard" },
      { to: "/reception/walk-in", label: "Walk-in Register" },
      { to: "/reception/patients", label: "Patients" },
      { to: "/reception/appointments", label: "Appointments" },
      { to: "/reception/display", label: "Queue Display" },
    ];
  }
  return [
    { to: "/admin/dashboard", label: "Dashboard" },
    { to: "/admin/departments", label: "Departments" },
    { to: "/admin/doctors", label: "Doctors" },
    { to: "/admin/users", label: "Users" },
    { to: "/admin/schedules", label: "Leave Oversight" },
    { to: "/admin/analytics", label: "Analytics" },
    { to: "/admin/reports", label: "Reports" },
    { to: "/admin/feedback", label: "Feedback" },
    { to: "/admin/audit", label: "Audit Trail" },
    { to: "/admin/settings", label: "Settings" },
  ];
};

export const Sidebar = ({ role, open, onNavigate }) => (
  <aside className={`fixed inset-y-0 left-0 z-40 w-60 transform bg-gray-800 text-gray-100 transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
    <div className="flex h-16 items-center gap-2 border-b border-gray-700 px-5">
      <Activity size={20} className="text-gray-300" />
      <div>
        <p className="text-sm font-bold tracking-wide">MediQueue</p>
        <p className="text-[10px] uppercase tracking-widest text-gray-400">Hospital Flow</p>
      </div>
    </div>
    <nav className="space-y-1 px-3 py-4">
      {navFor(role).map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `block rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-gray-700 text-white" : "text-gray-300 hover:bg-gray-700/60 hover:text-white"}`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  </aside>
);

export default Sidebar;
